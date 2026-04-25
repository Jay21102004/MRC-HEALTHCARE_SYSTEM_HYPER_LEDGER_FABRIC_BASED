const ROLE_ORG_MAP = {
  patient: "patientorg",
  doctor: "doctororg",
  lab: "laborg",
  pharmacy: "pharmacyorg",
  insurance: "insuranceorg"
};

const ROLE_MSP_MAP = {
  patient: "PatientOrgMSP",
  doctor: "DoctorOrgMSP",
  lab: "LabOrgMSP",
  pharmacy: "PharmacyOrgMSP",
  insurance: "InsuranceOrgMSP"
};

module.exports = { ROLE_ORG_MAP, ROLE_MSP_MAP };
