// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title IEMDreams - Dream Mining Engine
 * @dev Records dreams, emits events, supports DREAM token integration
 */
contract IEMDreams {
    event DreamRecorded(address indexed dreamer, string dream, uint256 timestamp);

    mapping(address => string[]) public dreams;
    mapping(address => uint256) public dreamCounts;

    function recordDream(string calldata _dream) external {
        dreams[msg.sender].push(_dream);
        dreamCounts[msg.sender]++;
        emit DreamRecorded(msg.sender, _dream, block.timestamp);
    }

    function getDreams(address dreamer) external view returns (string[] memory) {
        return dreams[dreamer];
    }

    function getDreamCount(address dreamer) external view returns (uint256) {
        return dreamCounts[dreamer];
    }
}