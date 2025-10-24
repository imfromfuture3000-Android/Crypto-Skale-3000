// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract Vault {
    address public owner;
    uint256 public totalFunds;
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    constructor() {
        owner = msg.sender;
    }

    function deposit() external payable {
        totalFunds += msg.value;
    }

    function withdraw(uint256 amount) external {
        require(msg.sender == owner, "Not authorized");
        require(amount <= totalFunds, "Insufficient funds");
        totalFunds -= amount;
        payable(owner).transfer(amount);
    }

    function transferOwnership(address _newOwner) external {
        require(msg.sender == owner, "Not authorized");
        require(_newOwner != address(0), "Invalid address");
        address previous = owner;
        owner = _newOwner;
        emit OwnershipTransferred(previous, _newOwner);
    }
}
