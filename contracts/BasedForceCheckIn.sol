// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BasedForce level check-in
/// @notice Records that a player checked in before a level. Holds no funds, has no owner,
///         takes no payment and asks for no token approvals.
contract BasedForceCheckIn {
    event CheckedIn(address indexed player, uint256 level);

    function checkIn(uint256 level) external {
        require(level > 1 && level <= 100, "bad level");
        emit CheckedIn(msg.sender, level);
    }
}
