# MRC System (Medical Record Chain) - Enterprise Fabric Edition

This project is upgraded from a mock starter to a real Hyperledger Fabric architecture with:

- Real Fabric transactions through Fabric Gateway SDK
- Multi-organization permissioned network
- Fabric CA-based identity lifecycle
- Modular healthcare chaincode
- Hybrid on-chain/off-chain storage model
- Role-based React portals
- Docker Compose orchestration for network + app stack

Mini-project mode now includes a simulated blockchain ledger backed by MongoDB for presentation/demo workflows.

## Repository Layout

```text
mrc-system/
  network/            # Fabric compose, configtx, org material, explorer config
  chaincode/          # Healthcare smart contracts and CouchDB indexes
  backend/            # Express API gateway + Fabric SDK + MongoDB
  frontend/           # React role portals and routing
  scripts/            # Network and app automation
  docs/               # Architecture and reports
  docker-compose.yml  # App stack compose
```

## Implemented Upgrades

### 1) Real Fabric network integration

- Backend no longer uses simulated tx mode.
- `backend/src/config/fabric.js` opens gRPC + Fabric Gateway connections.
- `backend/src/services/blockchain/fabricLedgerService.js` submits/evaluates chaincode transactions.
- For mini-project presentation flow, role actions are logged through a simulated ledger module (`backend/src/services/ledgerService.js`) while keeping Fabric architecture files in place for future upgrade.

### 2) Multi-organization network

- Defined orgs: `PatientOrg`, `DoctorOrg`, `LabOrg`, `PharmacyOrg`, `InsuranceOrg`.
- One peer per org with dedicated CouchDB.
- One orderer for transaction ordering.
- Main channel is `main-channel1`.

### 3) Fabric CA identity infrastructure

- CA services for all five orgs in `network/docker/docker-compose.fabric.yaml`.
- Identity enrollment automation scaffold in `scripts/register-enroll.sh`.
- JWT remains for frontend session handling, while blockchain calls are signed via org identities.

### 4) Layered backend architecture

- Express routes -> service layer -> Fabric Gateway.
- MongoDB retained for user/off-chain metadata.
- Security additions: Helmet, rate limiting, refresh token route, MFA hook.

### 5) Modular healthcare chaincode

In `chaincode/lib/mrc-contract.js`:
- `registerPatient`
- `registerDoctor`
- `grantConsent`
- `revokeConsent`
- `createPrescription`
- `uploadLabReport`
- `dispenseMedicine`
- `submitClaim`
- `approveClaim`
- `rejectClaim`
- `getPatientRecords`
- `getClaimHistory`
- `getAuditTrail`

Also includes audit events and consent validation.

### 6) Hybrid storage strategy

- On-chain: file hash, metadata, ownership, consent, claims, audit state.
- Off-chain: user records, profile data, report content (ready for GridFS/IPFS extension).

### 7) Role-based frontend portals

- Patient Portal
- Doctor Portal
- Lab Portal
- Pharmacy Portal
- Insurance Portal

Routing and UI split are implemented with React Router.

### 8) Full containerization

- Fabric infrastructure compose: `network/docker/docker-compose.fabric.yaml`
- App compose: `docker-compose.yml`
- ARM64-compatible images configured for MacBook M1.

### 9) CouchDB rich queries

- Chaincode query functions added.
- CouchDB indexes added in `chaincode/META-INF/statedb/couchdb/indexes/`.

### 10) End-to-end transaction workflow

Implemented as composable operations across consent -> records -> claims -> audit trail.

### 11) Security hardening

- TLS-enabled Fabric nodes
- bcrypt password hashing
- RBAC checks in routes
- API rate limiting
- refresh token endpoint
- optional MFA gate hook

### 12) Monitoring and admin visibility

- Hyperledger Explorer services included in Fabric compose.
- Admin and health modules can be expanded from current gateway APIs.

## Environment

Use `.env.example` as reference and set secrets in your real environment.

Important values:
- `FABRIC_CHANNEL=main-channel1`
- `FABRIC_CHAINCODE=mrc`
- Org peer endpoints and MSP IDs for all five orgs

## Start Commands

### Full stack up

```bash
cd /Users/admin/Desktop/PRAC/mrc-system
bash scripts/app-up.sh
```

### Full stack down

```bash
bash scripts/app-down.sh
```

### Fabric network bring-up flow

```bash
bash scripts/network-up.sh
```

## Endpoints

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5001`
- Backend health: `http://localhost:5001/health`
- Hyperledger Explorer: `http://localhost:8080`

## Trial Accounts (Testing Only)

Use these for quick end-to-end UI testing only.

- Patient: `patient@test.com` / `Test@123`
- Doctor: `doctor@test.com` / `Test@123`
- Lab: `lab@test.com` / `Test@123`
- Pharmacy: `pharmacy@test.com` / `Test@123`
- Insurance: `insurance@test.com` / `Test@123`

## Notes

- `scripts/deploy-chaincode.sh` is structured as a lifecycle deployment entrypoint and includes step placeholders for package/install/approve/commit across all orgs.
- `scripts/register-enroll.sh` uses the host `fabric-ca-client` when available and falls back to the `hyperledger/fabric-ca:1.5` image when Docker is available.
- `scripts/network-up.sh` auto-loads Fabric CLI binaries from `./bin` (for `configtxgen`, `peer`, `orderer`, `cryptogen`) and fails fast if they are missing.
- Simulated ledger APIs:
  - `POST /api/ledger` add transaction log
  - `GET /api/ledger` get ledger logs
  - `GET /api/ledger/summary` get dashboard summary
  - `POST /api/workflows/sample` generate patient->doctor->lab->pharmacy->insurance sample workflow
- Production rollout should externalize secrets, rotate certs, and enable private data collections for sensitive bilateral data domains.
- Delete or rotate trial credentials before any shared deployment.
