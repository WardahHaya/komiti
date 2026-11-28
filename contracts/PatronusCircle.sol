// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Patronus Circle
/// @notice A rotating savings circle (committee / kameti / tanda / susu) run by a
///         contract instead of an organizer. Members pay a fixed amount every round;
///         one member takes the whole pot each round, in the order they joined.
///
/// @dev Design rules
///  - No owner, no admin, no upgrade path: nobody can move member funds except the
///    rules below. The creator has no special power after creating the circle.
///  - Each member locks a security deposit when joining. If a member misses a round,
///    the deposit pays their share so the receiver still gets paid. The unused deposit
///    is returned after the circle completes.
///  - Known limits (by design, for a prototype): payout order is join order; a member
///    who has already received the pot and then stops paying can only lose their
///    deposit; only plain ERC-20 tokens are supported (no fee-on-transfer tokens).
///  - Testnet prototype. Not audited.
contract PatronusCircle is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Status {
        None,
        Open,
        Active,
        Completed
    }

    struct Circle {
        IERC20 token;
        address creator;
        uint128 contribution; // amount each member pays per round
        uint128 deposit; // security deposit each member locks on joining
        uint32 period; // seconds per round
        uint32 grace; // seconds after a round ends before misses are covered
        uint64 startTime; // set when the circle fills up
        uint8 size; // number of members == number of rounds
        uint8 round; // current round index, 0-based
        Status status;
        address[] members; // payout order == join order
    }

    uint8 public constant MIN_MEMBERS = 2;
    uint8 public constant MAX_MEMBERS = 20; // keeps settlement loops cheap
    uint32 public constant MIN_PERIOD = 60; // 1 minute, so demos are possible

    uint256 public circleCount;

    mapping(uint256 => Circle) private circles;
    mapping(uint256 => mapping(address => bool)) public isMember;
    mapping(uint256 => mapping(address => uint128)) public depositOf;
    mapping(uint256 => mapping(address => uint8)) public missedCount;
    mapping(uint256 => mapping(uint8 => mapping(address => bool))) public hasPaid;
    mapping(uint256 => mapping(uint8 => uint8)) public paidCount;

    event CircleCreated(
        uint256 indexed id,
        address indexed creator,
        address token,
        uint128 contribution,
        uint128 deposit,
        uint8 size,
        uint32 period,
        uint32 grace
    );
    event Joined(uint256 indexed id, address indexed member, uint8 slot);
    event Left(uint256 indexed id, address indexed member);
    event Started(uint256 indexed id, uint64 startTime);
    event Contributed(uint256 indexed id, uint8 indexed round, address indexed member);
    event DepositCovered(uint256 indexed id, uint8 indexed round, address indexed member);
    event Missed(uint256 indexed id, uint8 indexed round, address indexed member);
    event RoundSettled(
        uint256 indexed id,
        uint8 indexed round,
        address indexed recipient,
        uint256 payout,
        uint8 uncovered
    );
    event Completed(uint256 indexed id);
    event DepositClaimed(uint256 indexed id, address indexed member, uint256 amount);

    error BadParams();
    error WrongStatus();
    error AlreadyMember();
    error NotMember();
    error CircleFull();
    error RoundNotOpen();
    error AlreadyPaid();
    error NotSettleable();
    error NothingToClaim();

    // ---------------------------------------------------------------------
    // Create / join / leave
    // ---------------------------------------------------------------------

    /// @notice Create a circle. The creator joins as the first member (slot 0).
    /// @param depositMultiple security deposit as a multiple of `contribution` (1..size)
    function createCircle(
        IERC20 token,
        uint128 contribution,
        uint8 depositMultiple,
        uint8 size,
        uint32 period,
        uint32 grace
    ) external nonReentrant returns (uint256 id) {
        if (
            address(token) == address(0) || contribution == 0 || size < MIN_MEMBERS
                || size > MAX_MEMBERS || depositMultiple == 0 || depositMultiple > size
                || period < MIN_PERIOD || grace > period
        ) revert BadParams();

        id = ++circleCount;
        Circle storage c = circles[id];
        c.token = token;
        c.creator = msg.sender;
        c.contribution = contribution;
        c.deposit = contribution * depositMultiple;
        c.period = period;
        c.grace = grace;
        c.size = size;
        c.status = Status.Open;

        emit CircleCreated(id, msg.sender, address(token), contribution, c.deposit, size, period, grace);
        _join(id, c);
    }

    function join(uint256 id) external nonReentrant {
        Circle storage c = circles[id];
        if (c.status != Status.Open) revert WrongStatus();
        _join(id, c);
    }

    /// @notice Leave a circle that has not started yet and get the deposit back.
    function leave(uint256 id) external nonReentrant {
        Circle storage c = circles[id];
        if (c.status != Status.Open) revert WrongStatus();
        if (!isMember[id][msg.sender]) revert NotMember();

        // remove from the list while keeping everyone else's order
        uint256 len = c.members.length;
        uint256 i;
        for (; i < len; i++) {
            if (c.members[i] == msg.sender) break;
        }
        for (; i + 1 < len; i++) {
            c.members[i] = c.members[i + 1];
        }
        c.members.pop();

        isMember[id][msg.sender] = false;
        uint128 amount = depositOf[id][msg.sender];
        depositOf[id][msg.sender] = 0;

        emit Left(id, msg.sender);
        c.token.safeTransfer(msg.sender, amount);
    }

    function _join(uint256 id, Circle storage c) private {
        if (isMember[id][msg.sender]) revert AlreadyMember();
        if (c.members.length >= c.size) revert CircleFull();

        isMember[id][msg.sender] = true;
        depositOf[id][msg.sender] = c.deposit;
        c.members.push(msg.sender);
        emit Joined(id, msg.sender, uint8(c.members.length - 1));

        c.token.safeTransferFrom(msg.sender, address(this), c.deposit);

        if (c.members.length == c.size) {
            c.status = Status.Active;
            c.startTime = uint64(block.timestamp);
            emit Started(id, c.startTime);
        }
    }

    // ---------------------------------------------------------------------
    // Rounds
    // ---------------------------------------------------------------------

    /// @notice Pay your contribution for the current round.
    function contribute(uint256 id) external nonReentrant {
        Circle storage c = circles[id];
        if (c.status != Status.Active) revert WrongStatus();
        if (!isMember[id][msg.sender]) revert NotMember();

        uint8 r = c.round;
        if (block.timestamp < _roundStart(c, r)) revert RoundNotOpen();
        if (hasPaid[id][r][msg.sender]) revert AlreadyPaid();

        hasPaid[id][r][msg.sender] = true;
        paidCount[id][r] += 1;
        emit Contributed(id, r, msg.sender);

        c.token.safeTransferFrom(msg.sender, address(this), c.contribution);
    }

    /// @notice Pay out the current round. Anyone can call it once everyone has paid,
    ///         or once the round plus its grace period is over.
    function settleRound(uint256 id) external nonReentrant {
        Circle storage c = circles[id];
        if (c.status != Status.Active) revert WrongStatus();

        uint8 r = c.round;
        bool allPaid = paidCount[id][r] == c.size;
        if (!allPaid && block.timestamp < _roundStart(c, r) + c.period + c.grace) {
            revert NotSettleable();
        }

        uint8 uncovered;
        if (!allPaid) {
            uint256 len = c.members.length;
            for (uint256 i; i < len; i++) {
                address m = c.members[i];
                if (hasPaid[id][r][m]) continue;
                missedCount[id][m] += 1;
                if (depositOf[id][m] >= c.contribution) {
                    depositOf[id][m] -= c.contribution;
                    emit DepositCovered(id, r, m);
                } else {
                    uncovered += 1;
                    emit Missed(id, r, m);
                }
            }
        }

        address recipient = c.members[r];
        uint256 payout = uint256(c.contribution) * (c.size - uncovered);

        c.round = r + 1;
        if (c.round == c.size) {
            c.status = Status.Completed;
            emit Completed(id);
        }
        emit RoundSettled(id, r, recipient, payout, uncovered);

        if (payout > 0) c.token.safeTransfer(recipient, payout);
    }

    /// @notice After the circle completes, take back whatever deposit is left.
    function claimDeposit(uint256 id) external nonReentrant {
        Circle storage c = circles[id];
        if (c.status != Status.Completed) revert WrongStatus();
        if (!isMember[id][msg.sender]) revert NotMember();

        uint128 amount = depositOf[id][msg.sender];
        if (amount == 0) revert NothingToClaim();
        depositOf[id][msg.sender] = 0;

        emit DepositClaimed(id, msg.sender, amount);
        c.token.safeTransfer(msg.sender, amount);
    }

    // ---------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------

    function getCircle(uint256 id) external view returns (Circle memory) {
        return circles[id];
    }

    /// @notice When the given round opens for contributions.
    function roundStart(uint256 id, uint8 r) external view returns (uint64) {
        return _roundStart(circles[id], r);
    }

    function _roundStart(Circle storage c, uint8 r) private view returns (uint64) {
        return c.startTime + uint64(r) * c.period;
    }
}
