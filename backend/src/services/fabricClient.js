const { submit, evaluate } = require("./blockchain/fabricLedgerService");

async function submitToFabric(orgName, transactionName, ...args) {
  const result = await submit(orgName, transactionName, ...args);
  return {
    mode: "fabric",
    result
  };
}

async function evaluateFromFabric(orgName, transactionName, ...args) {
  return evaluate(orgName, transactionName, ...args);
}

module.exports = { submitToFabric, evaluateFromFabric };
