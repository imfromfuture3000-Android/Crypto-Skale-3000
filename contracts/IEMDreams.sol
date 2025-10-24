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
        require(bytes(_dream).length > 0, "Empty dream not allowed");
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

    // Helper to page through dreams to avoid unbounded return sizes
    function getDreamsSlice(address dreamer, uint256 offset, uint256 limit)
        external
        view
        returns (string[] memory)
    {
        uint256 total = dreams[dreamer].length;
        if (offset >= total) {
            return new string[](0);
        }
        uint256 endExclusive = offset + limit;
        if (endExclusive > total) {
            endExclusive = total;
        }
        uint256 sliceLen = endExclusive - offset;
        string[] memory slice = new string[](sliceLen);
        for (uint256 i = 0; i < sliceLen; i++) {
            slice[i] = dreams[dreamer][offset + i];
        }
        return slice;
    }
}