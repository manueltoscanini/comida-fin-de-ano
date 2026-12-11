const SHEET_ID = "1cKBy3PUk0CYAnJJdLhNlZH6EgW5rZWZcOfknYESEGH8";

function getSheet() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Fecha",
      "Nombre",
      "¿Qué vas a comer?",
      "¿Ya transferiste?",
      "Requisito / Comentario",
    ]);
  }
  return sheet;
}

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const sheet = getSheet();
  sheet.appendRow([
    data.fecha || new Date().toLocaleString("es-UY"),
    data.nombre || "",
    data.comida || "",
    data.transferiste || "",
    data.comentario || "",
  ]);

  return ContentService.createTextOutput(
    JSON.stringify({ ok: true })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) {
    return ContentService.createTextOutput("[]").setMimeType(
      ContentService.MimeType.JSON
    );
  }

  const rows = values
    .slice(1)
    .reverse()
    .map((r) => ({
      fecha: r[0],
      nombre: r[1],
      comida: r[2],
      transferiste: r[3],
      comentario: r[4],
    }));

  return ContentService.createTextOutput(JSON.stringify(rows)).setMimeType(
    ContentService.MimeType.JSON
  );
}
