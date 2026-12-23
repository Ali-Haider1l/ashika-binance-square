#!/usr/bin/env node

// Authentication-only probe based on Binance's official Square skill.
// It requests a temporary image-upload ticket, but never uploads media or publishes content.
const apiKey = process.env.BINANCE_SQUARE_OPENAPI_KEY?.trim();
if (!apiKey) {
  console.error("Missing BINANCE_SQUARE_OPENAPI_KEY GitHub Actions secret.");
  process.exit(1);
}

const endpoint = "https://www.binance.com/bapi/composite/v2/public/pgc/openApi/image/presignedUrl";
try {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "X-Square-OpenAPI-Key": apiKey,
      "Content-Type": "application/json",
      clienttype: "binanceSkill",
    },
    body: JSON.stringify({ imageName: "ashika-auth-check-unused.png" }),
  });

  const raw = await response.text();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    console.error(`Binance returned a non-JSON response (HTTP ${response.status}).`);
    process.exit(1);
  }

  if (!response.ok || data.code !== "000000") {
    console.error(`Binance Square authentication failed (HTTP ${response.status}, code ${data.code ?? "unknown"}): ${data.message ?? "No error message"}`);
    process.exit(1);
  }

  if (!data.data?.presignedUrl || !data.data?.fileTicket) {
    console.error("Binance responded, but the expected upload-ticket fields were missing; authentication is inconclusive.");
    process.exit(1);
  }

  // Deliberately do not print the presigned URL or file ticket.
  console.log("BINANCE SQUARE API AUTHENTICATION: SUCCESS");
  console.log("A temporary upload ticket was obtained. No file was uploaded and no post was created.");
} catch (error) {
  console.error(`Authentication check could not reach Binance: ${error.message}`);
  process.exit(1);
}
