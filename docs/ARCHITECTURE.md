# Enterprise MRC Architecture

## Network Topology

- 1 orderer node: `orderer.mrc.health`
- 5 organizations:
  - `PatientOrg` with `peer0.patientorg.mrc.health` + CouchDB + CA
  - `DoctorOrg` with `peer0.doctororg.mrc.health` + CouchDB + CA
  - `LabOrg` with `peer0.laborg.mrc.health` + CouchDB + CA
  - `PharmacyOrg` with `peer0.pharmacyorg.mrc.health` + CouchDB + CA
  - `InsuranceOrg` with `peer0.insuranceorg.mrc.health` + CouchDB + CA
- Main channel: `main-channel1`
- Chaincode: `mrc`

## Security Model

- TLS is enabled on orderer, peers, and CAs.
- Users authenticate via JWT for UI sessions.
- Blockchain actions are signed with Fabric identities by organization.
- Passwords are hashed with bcrypt in MongoDB.
- API rate limiting and Helmet are enabled in backend.
- MFA hook exists in auth flow (OTP support placeholder).

## Data Strategy

- On-chain: hashes, metadata, consent state, claims state, audit trail.
- Off-chain: user profile data, notifications, file payloads and report content.
- Intended file strategy: MongoDB GridFS or IPFS, with integrity hash anchored on-chain.

## Transaction Workflow

1. Patient grants consent to provider role.
2. Doctor writes prescription transaction.
3. Lab uploads report transaction.
4. Pharmacy dispenses medicine transaction.
5. Patient submits insurance claim.
6. Insurance approves/rejects claim.
7. Audit trail query returns complete immutable workflow history.
