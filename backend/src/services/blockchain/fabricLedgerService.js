const { getContract } = require("../../config/fabric");

async function submit(orgName, fn, ...args) {
  const { contract, gateway, client } = getContract(orgName);
  try {
    const response = await contract.submitTransaction(fn, ...args);
    const payload = response.length ? JSON.parse(response.toString()) : {};
    return payload;
  } finally {
    gateway.close();
    client.close();
  }
}

async function evaluate(orgName, fn, ...args) {
  const { contract, gateway, client } = getContract(orgName);
  try {
    const response = await contract.evaluateTransaction(fn, ...args);
    return response.length ? JSON.parse(response.toString()) : {};
  } finally {
    gateway.close();
    client.close();
  }
}

module.exports = {
  submit,
  evaluate
};
