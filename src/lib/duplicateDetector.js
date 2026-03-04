/**
 * Duplicate Lead Detector
 * Checks if a lead with the same phone or name already exists.
 * Returns matches with confidence scores.
 */

function normalize(str) {
  return (str || "").toLowerCase().replace(/[\s\-()]/g, "").trim();
}

function normalizePhone(phone) {
  return (phone || "").replace(/[\s\-()\.+]/g, "").replace(/^91/, "").replace(/^0/, "");
}

/**
 * Check for duplicate leads
 * @param {Object} newLead - The lead being added
 * @param {Array} existingLeads - All existing leads
 * @returns {{ isDuplicate: boolean, matches: Array, highestConfidence: number }}
 */
export function detectDuplicates(newLead, existingLeads) {
  const matches = [];
  const newPhone = normalizePhone(newLead.phone);
  const newName = normalize(newLead.contactName);
  const newEmail = normalize(newLead.email);

  for (const existing of existingLeads) {
    let confidence = 0;
    const reasons = [];

    // Exact phone match (highest confidence)
    const exPhone = normalizePhone(existing.phone);
    if (newPhone && exPhone && newPhone === exPhone) {
      confidence += 70;
      reasons.push(`Same phone: ${existing.phone}`);
    }

    // Exact email match
    const exEmail = normalize(existing.email);
    if (newEmail && exEmail && newEmail === exEmail) {
      confidence += 60;
      reasons.push(`Same email: ${existing.email}`);
    }

    // Name match
    const exName = normalize(existing.contactName);
    if (newName && exName) {
      if (newName === exName) {
        confidence += 40;
        reasons.push(`Same name: ${existing.contactName}`);
      } else if (newName.includes(exName) || exName.includes(newName)) {
        confidence += 20;
        reasons.push(`Similar name: ${existing.contactName}`);
      }
    }

    // Same company
    const newCompany = normalize(newLead.companyName);
    const exCompany = normalize(existing.companyName);
    if (newCompany && exCompany && newCompany === exCompany) {
      confidence += 15;
      reasons.push(`Same company: ${existing.companyName}`);
    }

    if (confidence >= 40) {
      matches.push({
        existingLead: existing,
        confidence: Math.min(confidence, 100),
        reasons,
      });
    }
  }

  // Sort by confidence descending
  matches.sort((a, b) => b.confidence - a.confidence);

  return {
    isDuplicate: matches.length > 0,
    matches,
    highestConfidence: matches.length > 0 ? matches[0].confidence : 0,
  };
}
