// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title Vault
 * @dev Minimal ETH vault with safer withdrawals and accounting
 */
contract Vault {
    address public owner;

    // Simple non-reentrancy guard (no external deps)
    uint256 private _reentrancyGuard = 1; // 1 = unlocked, 2 = locked

    event Deposited(address indexed from, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    // Accept direct ETH transfers
    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    // Optional explicit deposit entrypoint
    function deposit() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        require(msg.sender == owner, "Not authorized");
        require(amount <= address(this).balance, "Insufficient funds");

        // nonReentrant
        require(_reentrancyGuard == 1, "ReentrancyGuard: reentrant call");
        _reentrancyGuard = 2;

        (bool sent, ) = payable(owner).call{value: amount}("");
        require(sent, "ETH transfer failed");
        emit Withdrawn(owner, amount);

        _reentrancyGuard = 1;
    }

    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
