import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { Donor } from "../models/Donor.js";
import { BloodRequest } from "../models/BloodRequest.js";
import { ContactRequest } from "../models/ContactRequest.js";
import { Notification } from "../models/Notification.js";
import { DonationHistory } from "../models/DonationHistory.js";
import { resolveApproximateCoordinates } from "../utils/cityCoordinates.js";
import { env } from "../config/env.js";
const DEMO_DONOR_EMAIL = "donor.demo@bloodconnect.local";
const DEMO_RECIPIENT_EMAIL = "recipient.demo@bloodconnect.local";
const DEMO_DONORS = [
  {
    fullName: "Maya Lin",
    email: DEMO_DONOR_EMAIL,
    phone: "+1 (617) 555-0142",
    age: 29,
    gender: "female",
    bloodGroup: "O-",
    city: "Boston",
    state: "Massachusetts",
    pinCode: "02114",
    approximateLocation: "Beacon Hill / West End area, Boston",
    daysAgoDonated: 95,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Daniel Okafor",
    email: "daniel.okafor.demo@bloodconnect.local",
    phone: "+1 (617) 555-0188",
    age: 34,
    gender: "male",
    bloodGroup: "A+",
    city: "Boston",
    state: "Massachusetts",
    pinCode: "02115",
    approximateLocation: "Longwood Medical Area, Boston",
    daysAgoDonated: 112,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Priya Nair",
    email: "priya.nair.demo@bloodconnect.local",
    phone: "+1 (212) 555-0193",
    age: 27,
    gender: "female",
    bloodGroup: "B+",
    city: "New York",
    state: "New York",
    pinCode: "10016",
    approximateLocation: "Murray Hill / Midtown East, New York",
    daysAgoDonated: 80,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Carlos Mendez",
    email: "carlos.mendez.demo@bloodconnect.local",
    phone: "+1 (312) 555-0117",
    age: 41,
    gender: "male",
    bloodGroup: "O+",
    city: "Chicago",
    state: "Illinois",
    pinCode: "60611",
    approximateLocation: "Streeterville Medical District, Chicago",
    daysAgoDonated: 140,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Hannah Brooks",
    email: "hannah.brooks.demo@bloodconnect.local",
    phone: "+1 (206) 555-0164",
    age: 31,
    gender: "female",
    bloodGroup: "AB-",
    city: "Seattle",
    state: "Washington",
    pinCode: "98104",
    approximateLocation: "First Hill Hospital Corridor, Seattle",
    daysAgoDonated: null,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Arjun Deshmukh",
    email: "arjun.deshmukh.demo@bloodconnect.local",
    phone: "+1 (512) 555-0151",
    age: 36,
    gender: "male",
    bloodGroup: "A-",
    city: "Austin",
    state: "Texas",
    pinCode: "78701",
    approximateLocation: "Downtown Medical Parkway, Austin",
    daysAgoDonated: 74,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Rachel Kim",
    email: "rachel.kim.demo@bloodconnect.local",
    phone: "+1 (415) 555-0136",
    age: 25,
    gender: "female",
    bloodGroup: "B-",
    city: "San Francisco",
    state: "California",
    pinCode: "94143",
    approximateLocation: "Parnassus Heights, San Francisco",
    daysAgoDonated: 120,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Samuel Mensah",
    email: "samuel.mensah.demo@bloodconnect.local",
    phone: "+1 (303) 555-0172",
    age: 38,
    gender: "male",
    bloodGroup: "AB+",
    city: "Denver",
    state: "Colorado",
    pinCode: "80206",
    approximateLocation: "Congress Park / Midtown, Denver",
    daysAgoDonated: 25,
    isAvailable: false,
    isVerified: true
  },
  {
    fullName: "Claire Bennett",
    email: "claire.bennett.demo@bloodconnect.local",
    phone: "+1 (404) 555-0129",
    age: 30,
    gender: "female",
    bloodGroup: "O+",
    city: "Atlanta",
    state: "Georgia",
    pinCode: "30322",
    approximateLocation: "Druid Hills / Clifton Corridor, Atlanta",
    daysAgoDonated: 88,
    isAvailable: true,
    isVerified: false
  },
  {
    fullName: "David Alvarez",
    email: "david.alvarez.demo@bloodconnect.local",
    phone: "+1 (617) 555-0199",
    age: 44,
    gender: "male",
    bloodGroup: "O-",
    city: "Boston",
    state: "Massachusetts",
    pinCode: "02116",
    approximateLocation: "Back Bay, Boston",
    daysAgoDonated: 165,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Ananya Rao",
    email: "ananya.rao.demo@bloodconnect.local",
    phone: "+1 (212) 555-0148",
    age: 28,
    gender: "female",
    bloodGroup: "A+",
    city: "New York",
    state: "New York",
    pinCode: "10021",
    approximateLocation: "Upper East Side, New York",
    daysAgoDonated: 105,
    isAvailable: true,
    isVerified: true
  },
  {
    fullName: "Noah Patel",
    email: "noah.patel.demo@bloodconnect.local",
    phone: "+1 (512) 555-0177",
    age: 33,
    gender: "male",
    bloodGroup: "B+",
    city: "Austin",
    state: "Texas",
    pinCode: "78705",
    approximateLocation: "Central Campus / Hyde Park, Austin",
    daysAgoDonated: 90,
    isAvailable: true,
    isVerified: false
  }
];
async function seedDemoDataIfEmpty() {
  if (env.adminEmail && env.adminPassword) {
    const existingAdmin = await User.findOne({ email: env.adminEmail });
    if (!existingAdmin) {
      const hash = await bcrypt.hash(env.adminPassword, 10);
      await User.create({
        fullName: "BloodConnect Administrator",
        email: env.adminEmail,
        phone: "+1 (617) 555-0100",
        passwordHash: hash,
        city: "Boston",
        state: "Massachusetts",
        role: "admin",
        status: "active",
        isDemoData: false
      });
    }
  }
  const donorCount = await Donor.countDocuments();
  if (donorCount > 0) {
    return;
  }
  console.log("[BloodConnect Seed] Populating clearly labelled demonstration dataset...");
  const demoRandomPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
  const createdDonors = [];
  for (let i = 0; i < DEMO_DONORS.length; i++) {
    const spec = DEMO_DONORS[i];
    const coords = resolveApproximateCoordinates(spec.city, spec.state, i + 1);
    const user = await User.create({
      fullName: spec.fullName,
      email: spec.email,
      phone: spec.phone,
      passwordHash: demoRandomPasswordHash,
      city: spec.city,
      state: spec.state,
      role: "donor",
      status: "active",
      isDemoData: true
    });
    const lastDonationDate = spec.daysAgoDonated !== null ? new Date(Date.now() - spec.daysAgoDonated * 24 * 60 * 60 * 1e3) : null;
    const donor = await Donor.create({
      userId: user._id,
      fullName: spec.fullName,
      age: spec.age,
      gender: spec.gender,
      bloodGroup: spec.bloodGroup,
      phone: spec.phone,
      email: spec.email,
      city: spec.city,
      state: spec.state,
      pinCode: spec.pinCode,
      approximateLocation: spec.approximateLocation,
      latitude: coords.lat,
      longitude: coords.lng,
      lastDonationDate,
      shareLastDonationDate: true,
      isAvailable: spec.isAvailable,
      consentToContact: true,
      isVerified: spec.isVerified,
      verifiedAt: spec.isVerified ? new Date(Date.now() - 15 * 24 * 60 * 60 * 1e3) : null,
      isDemoData: true
    });
    createdDonors.push({ user, donor });
  }
  const primaryRecipient = await User.create({
    fullName: "Dr. Elena Vance",
    email: DEMO_RECIPIENT_EMAIL,
    phone: "+1 (617) 555-0110",
    passwordHash: demoRandomPasswordHash,
    city: "Boston",
    state: "Massachusetts",
    role: "recipient",
    status: "active",
    isDemoData: true
  });
  const secondaryRecipient = await User.create({
    fullName: "Marcus Reid",
    email: "marcus.reid.demo@bloodconnect.local",
    phone: "+1 (212) 555-0122",
    passwordHash: demoRandomPasswordHash,
    city: "New York",
    state: "New York",
    role: "recipient",
    status: "active",
    isDemoData: true
  });
  const bostonCoord = resolveApproximateCoordinates("Boston", "Massachusetts", 21);
  const nyCoord = resolveApproximateCoordinates("New York", "New York", 22);
  const chicagoCoord = resolveApproximateCoordinates("Chicago", "Illinois", 23);
  const austinCoord = resolveApproximateCoordinates("Austin", "Texas", 24);
  const req1 = await BloodRequest.create({
    requestCode: "BC-REQ-2026-1001",
    requesterId: primaryRecipient._id,
    patientIdentifier: "Ward 4B \u2014 Surgical Case #408 (Sample)",
    requiredBloodGroup: "O-",
    unitsRequired: 2,
    hospitalName: "Harborview General Medical Center",
    hospitalCity: "Boston",
    hospitalState: "Massachusetts",
    hospitalAddress: "55 Fruit Street, Transfusion Desk",
    pinCode: "02114",
    latitude: bostonCoord.lat,
    longitude: bostonCoord.lng,
    requiredDate: new Date(Date.now() + 18 * 60 * 60 * 1e3),
    priority: "Critical",
    contactPersonName: "Dr. Elena Vance",
    contactPhone: "+1 (617) 555-0110",
    additionalInfo: "Scheduled emergency trauma reserve. Blood bank cross-match open 24/7.",
    status: "Verified",
    notifiedDonorCount: 2,
    isDemoData: true
  });
  const req2 = await BloodRequest.create({
    requestCode: "BC-REQ-2026-1002",
    requesterId: primaryRecipient._id,
    patientIdentifier: "Oncology Unit \u2014 Case #219 (Sample)",
    requiredBloodGroup: "A+",
    unitsRequired: 1,
    hospitalName: "Beacon Clinical Blood Center",
    hospitalCity: "Boston",
    hospitalState: "Massachusetts",
    hospitalAddress: "330 Brookline Ave, Donor Pavilion",
    pinCode: "02115",
    latitude: bostonCoord.lat + 8e-3,
    longitude: bostonCoord.lng - 0.01,
    requiredDate: new Date(Date.now() + 48 * 60 * 60 * 1e3),
    priority: "Urgent",
    contactPersonName: "Dr. Elena Vance",
    contactPhone: "+1 (617) 555-0110",
    additionalInfo: "Please check in at Donor Pavilion Reception.",
    status: "Donor Contacted",
    notifiedDonorCount: 3,
    isDemoData: true
  });
  const req3 = await BloodRequest.create({
    requestCode: "BC-REQ-2026-1003",
    requesterId: secondaryRecipient._id,
    patientIdentifier: "Cardiology \u2014 Case #772 (Sample)",
    requiredBloodGroup: "B+",
    unitsRequired: 2,
    hospitalName: "Midtown University Hospital",
    hospitalCity: "New York",
    hospitalState: "New York",
    hospitalAddress: "550 First Avenue, Blood Bank Wing",
    pinCode: "10016",
    latitude: nyCoord.lat,
    longitude: nyCoord.lng,
    requiredDate: new Date(Date.now() + 36 * 60 * 60 * 1e3),
    priority: "Urgent",
    contactPersonName: "Marcus Reid",
    contactPhone: "+1 (212) 555-0122",
    additionalInfo: "Pre-operative whole blood coordination.",
    status: "Pending",
    notifiedDonorCount: 2,
    isDemoData: true
  });
  await BloodRequest.create({
    requestCode: "BC-REQ-2026-1004",
    requesterId: primaryRecipient._id,
    patientIdentifier: "Maternity Care \u2014 Case #114 (Sample)",
    requiredBloodGroup: "O+",
    unitsRequired: 2,
    hospitalName: "Lakeside Memorial Hospital",
    hospitalCity: "Chicago",
    hospitalState: "Illinois",
    hospitalAddress: "251 E Huron St, Blood Services",
    pinCode: "60611",
    latitude: chicagoCoord.lat,
    longitude: chicagoCoord.lng,
    requiredDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1e3),
    priority: "Urgent",
    contactPersonName: "Dr. Elena Vance",
    contactPhone: "+1 (617) 555-0110",
    additionalInfo: "Successfully coordinated and verified by hospital blood bank.",
    status: "Fulfilled",
    notifiedDonorCount: 2,
    isDemoData: true
  });
  await BloodRequest.create({
    requestCode: "BC-REQ-2026-1005",
    requesterId: secondaryRecipient._id,
    patientIdentifier: "Orthopedic Unit \u2014 Case #502 (Sample)",
    requiredBloodGroup: "A-",
    unitsRequired: 1,
    hospitalName: "Central Texas Medical Center",
    hospitalCity: "Austin",
    hospitalState: "Texas",
    hospitalAddress: "1201 W 38th St, Donor Wing",
    pinCode: "78705",
    latitude: austinCoord.lat,
    longitude: austinCoord.lng,
    requiredDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1e3),
    priority: "Standard",
    contactPersonName: "Marcus Reid",
    contactPhone: "+1 (212) 555-0122",
    additionalInfo: "Completed prior to surgery.",
    status: "Fulfilled",
    notifiedDonorCount: 1,
    isDemoData: true
  });
  const primaryDonor = createdDonors[0];
  const secondDonor = createdDonors[1];
  await DonationHistory.create([
    {
      donorId: primaryDonor.donor._id,
      userId: primaryDonor.user._id,
      bloodGroup: "O-",
      unitsDonated: 1,
      bloodBankOrHospital: "Harborview General Blood Bank",
      city: "Boston",
      donationDate: new Date(Date.now() - 95 * 24 * 60 * 60 * 1e3),
      notes: "Whole blood donation \u2014 standard blood bank screening completed (Sample record)",
      verifiedByBloodBank: true,
      isDemoData: true
    },
    {
      donorId: primaryDonor.donor._id,
      userId: primaryDonor.user._id,
      bloodGroup: "O-",
      unitsDonated: 1,
      bloodBankOrHospital: "Beacon Clinical Blood Center",
      city: "Boston",
      donationDate: new Date(Date.now() - 185 * 24 * 60 * 60 * 1e3),
      notes: "Emergency community drive donation (Sample record)",
      verifiedByBloodBank: true,
      isDemoData: true
    },
    {
      donorId: secondDonor.donor._id,
      userId: secondDonor.user._id,
      bloodGroup: "A+",
      unitsDonated: 1,
      bloodBankOrHospital: "Beacon Clinical Blood Center",
      city: "Boston",
      donationDate: new Date(Date.now() - 112 * 24 * 60 * 60 * 1e3),
      notes: "Scheduled platelet & whole blood visit (Sample record)",
      verifiedByBloodBank: true,
      isDemoData: true
    }
  ]);
  const contactReq = await ContactRequest.create({
    requesterId: primaryRecipient._id,
    donorId: primaryDonor.donor._id,
    donorUserId: primaryDonor.user._id,
    bloodRequestId: req1._id,
    message: "Hello Maya, Harborview General Medical Center has a verified Critical O- request (BC-REQ-2026-1001). Are you available to visit the blood bank today for screening?",
    hospitalName: req1.hospitalName,
    requiredBloodGroup: req1.requiredBloodGroup,
    status: "Pending",
    isDemoData: true
  });
  await Notification.create([
    {
      userId: primaryDonor.user._id,
      type: "emergency_match",
      title: "Critical O- Blood Needed in Boston",
      message: `Harborview General Medical Center requires 2 unit(s) of O- (exact match). Request ID: ${req1.requestCode}.`,
      relatedRequestId: req1._id,
      isRead: false
    },
    {
      userId: primaryDonor.user._id,
      type: "contact_request",
      title: "New Consent-Based Contact Request",
      message: "Dr. Elena Vance requested permission to coordinate with you regarding BC-REQ-2026-1001.",
      relatedRequestId: req1._id,
      relatedContactRequestId: contactReq._id,
      isRead: false
    },
    {
      userId: primaryRecipient._id,
      type: "request_status",
      title: "Request BC-REQ-2026-1001 Verified",
      message: "Your emergency blood request for O- at Harborview General Medical Center has been verified and 2 compatible local donors were notified.",
      relatedRequestId: req1._id,
      isRead: false
    }
  ]);
  console.log("[BloodConnect Seed] Demonstration dataset ready.");
}
export {
  DEMO_DONOR_EMAIL,
  DEMO_RECIPIENT_EMAIL,
  seedDemoDataIfEmpty
};
