const fs = require("fs");
const crypto = require("crypto");
const path = require("path");
const grpc = require("@grpc/grpc-js");
const { connect, signers, hash } = require("@hyperledger/fabric-gateway");

const CHANNEL_NAME = process.env.FABRIC_CHANNEL || "main-channel1";
const CHAINCODE_NAME = process.env.FABRIC_CHAINCODE || "mrc";

function orgConfig(orgName) {
  const root = process.env.FABRIC_ORGS_ROOT || path.resolve(__dirname, "../../network/organizations");
  const peerAddress = process.env[`FABRIC_${orgName.toUpperCase()}_PEER_ENDPOINT`];
  const hostAlias = process.env[`FABRIC_${orgName.toUpperCase()}_PEER_HOST_ALIAS`];
  const mspId = process.env[`FABRIC_${orgName.toUpperCase()}_MSP_ID`];
  const certPath = process.env[`FABRIC_${orgName.toUpperCase()}_APPUSER_CERT`]
    || path.join(root, "peerOrganizations", `${orgName}.mrc.health`, "users", "appUser@" + `${orgName}.mrc.health`, "msp", "signcerts", "cert.pem");
  const keyDir = process.env[`FABRIC_${orgName.toUpperCase()}_APPUSER_KEY_DIR`]
    || path.join(root, "peerOrganizations", `${orgName}.mrc.health`, "users", "appUser@" + `${orgName}.mrc.health`, "msp", "keystore");
  const tlsCertPath = process.env[`FABRIC_${orgName.toUpperCase()}_TLS_CERT`]
    || path.join(root, "peerOrganizations", `${orgName}.mrc.health`, "peers", `peer0.${orgName}.mrc.health`, "tls", "ca.crt");

  if (!peerAddress || !hostAlias || !mspId) {
    throw new Error(`Missing Fabric org env configuration for ${orgName}`);
  }

  return { peerAddress, hostAlias, mspId, certPath, keyDir, tlsCertPath };
}

function createGatewayForOrg(orgName) {
  const cfg = orgConfig(orgName);
  const tlsRootCert = fs.readFileSync(cfg.tlsCertPath);
  const tlsCredentials = grpc.credentials.createSsl(tlsRootCert);
  const client = new grpc.Client(cfg.peerAddress, tlsCredentials, {
    "grpc.ssl_target_name_override": cfg.hostAlias
  });

  const cert = fs.readFileSync(cfg.certPath);
  const keyFile = fs.readdirSync(cfg.keyDir)[0];
  if (!keyFile) {
    throw new Error(`No private key found in ${cfg.keyDir}`);
  }
  const key = fs.readFileSync(path.join(cfg.keyDir, keyFile));
  const privateKey = crypto.createPrivateKey(key);

  const gateway = connect({
    client,
    identity: {
      mspId: cfg.mspId,
      credentials: cert
    },
    signer: signers.newPrivateKeySigner(privateKey),
    hash: hash.sha256
  });

  return { gateway, client };
}

function getContract(orgName) {
  const { gateway, client } = createGatewayForOrg(orgName);
  const network = gateway.getNetwork(CHANNEL_NAME);
  const contract = network.getContract(CHAINCODE_NAME);
  return { contract, gateway, client };
}

module.exports = {
  getContract,
  CHANNEL_NAME,
  CHAINCODE_NAME
};
