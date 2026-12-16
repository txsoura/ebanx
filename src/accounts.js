class Accounts {
  constructor() {
    this.balances = new Map();
  }

  reset() {
    this.balances.clear();
  }

  balance(id) {
    return this.balances.get(id);
  }

  deposit(id, amount) {
    const balance = (this.balances.get(id) ?? 0) + amount;
    this.balances.set(id, balance);
    return { id, balance };
  }

  withdraw(id, amount) {
    if (!this.balances.has(id)) return null;

    const balance = this.balances.get(id) - amount;
    this.balances.set(id, balance);
    return { id, balance };
  }

  transfer(originId, destinationId, amount) {
    if (!this.balances.has(originId)) return null;

    this.withdraw(originId, amount);
    const destination = this.deposit(destinationId, amount);
    return {
      origin: { id: originId, balance: this.balances.get(originId) },
      destination
    };
  }
}

module.exports = Accounts;
