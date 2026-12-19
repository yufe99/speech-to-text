/*!
 * Speech to Text — in-browser DOCX export for pages/export.html.
 *
 * Builds a real .docx (OOXML) package entirely on the device: the file is a
 * ZIP written with the STORE method (no compression) plus a CRC32 for every
 * entry, so no library, network request or build step is involved.
 *
 * The transcript text is read from the <textarea> on the export page, split
 * into lines, and each line becomes one editable Word paragraph prefixed with
 * the same [mm:ss] stamp the TXT export uses. No audio and no transcript text
 * ever leaves the browser.
 *
 * Public API (window.STTDocx):
 *   mime            the .docx media type
 *   crc32(bytes)    CRC32 of a Uint8Array
 *   paragraphs(t)   transcript text -> timestamped line array
 *   build(t)        -> { bytes: Uint8Array, lines: string[] } or null
 *   download(t, n)  -> true when the browser download was triggered
 */
(function (global) {
  "use strict";

  var MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  var W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  var R_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
  var CT_NS = "http://schemas.openxmlformats.org/package/2006/content-types";

  /* ---------- CRC32 (IEEE 802.3) ---------- */
  var CRC_TABLE = (function () {
    var table = new Uint32Array(256), c, n, k;
    for (n = 0; n < 256; n++) {
      c = n;
      for (k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF, i;
    for (i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  var encoder = new TextEncoder();
  function utf8(str) { return encoder.encode(str); }

  /* ---------- Transcript text -> timestamped lines ---------- */
  function fmtTime(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    var m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }

  var STAMP = /^\[\d{1,3}:\d{2}(?::\d{2})?\]/;

  function transcriptLines(text) {
    var raw = String(text == null ? "" : text).replace(/\r\n?/g, "\n").split("\n");
    var lines = [], i, line;
    for (i = 0; i < raw.length; i++) {
      line = raw[i].replace(/\s+/g, " ").trim();
      if (line) lines.push(line);
    }
    return lines;
  }

  function numberedLines(text) {
    var lines = transcriptLines(text), out = [], estimate = 0, i, line;
    for (i = 0; i < lines.length; i++) {
      line = lines[i];
      if (STAMP.test(line)) {
        out.push(line);
      } else {
        out.push("[" + fmtTime(estimate * 5) + "] " + line);
        estimate++;
      }
    }
    return out;
  }

  /* ---------- OOXML parts ---------- */
  function xml(str) {
    return String(str)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .replace(/[&<>"']/g, function (ch) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[ch];
      });
  }

  function paragraph(text) {
    return "<w:p><w:r><w:t xml:space=\"preserve\">" + xml(text) + "</w:t></w:r></w:p>";
  }

  function documentXml(lines) {
    var body = "", i;
    for (i = 0; i < lines.length; i++) body += paragraph(lines[i]);
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="' + W_NS + '"><w:body>' + body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>' +
      '</w:sectPr></w:body></w:document>';
  }

  var CONTENT_TYPES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="' + CT_NS + '">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
    '</Types>';

  var ROOT_RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="' + R_NS + '">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    '</Relationships>';

  var DOC_RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="' + R_NS + '">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:styles xmlns:w="' + W_NS + '">' +
    '<w:docDefaults>' +
    '<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault>' +
    '</w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>' +
    '<w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr>' +
    '<w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>' +
    '</w:styles>';

  /* ---------- ZIP, STORE method ---------- */
  var DOS_TIME = 0;
  var DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;

  function zip(files) {
    var parts = [], central = [], offset = 0, i, view;
    var nameBytes, data, crc, lh, cd, total, pos, out, eocd, cdOffset, cdSize;

    for (i = 0; i < files.length; i++) {
      nameBytes = utf8(files[i].name);
      data = utf8(files[i].content);
      crc = crc32(data);

      lh = new Uint8Array(30 + nameBytes.length);
      view = new DataView(lh.buffer);
      view.setUint32(0, 0x04034b50, true);
      view.setUint16(4, 20, true);
      view.setUint16(6, 0x0800, true);
      view.setUint16(8, 0, true);
      view.setUint16(10, DOS_TIME, true);
      view.setUint16(12, DOS_DATE, true);
      view.setUint32(14, crc, true);
      view.setUint32(18, data.length, true);
      view.setUint32(22, data.length, true);
      view.setUint16(26, nameBytes.length, true);
      view.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      parts.push(lh, data);

      cd = new Uint8Array(46 + nameBytes.length);
      view = new DataView(cd.buffer);
      view.setUint32(0, 0x02014b50, true);
      view.setUint16(4, 20, true);
      view.setUint16(6, 20, true);
      view.setUint16(8, 0x0800, true);
      view.setUint16(10, 0, true);
      view.setUint16(12, DOS_TIME, true);
      view.setUint16(14, DOS_DATE, true);
      view.setUint32(16, crc, true);
      view.setUint32(20, data.length, true);
      view.setUint32(24, data.length, true);
      view.setUint16(28, nameBytes.length, true);
      view.setUint16(30, 0, true);
      view.setUint16(32, 0, true);
      view.setUint16(34, 0, true);
      view.setUint16(36, 0, true);
      view.setUint32(38, 0, true);
      view.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      central.push(cd);

      offset += lh.length + data.length;
    }

    cdOffset = 0;
    for (i = 0; i < parts.length; i++) cdOffset += parts[i].length;
    cdSize = 0;
    for (i = 0; i < central.length; i++) cdSize += central[i].length;

    total = cdOffset + cdSize + 22;
    out = new Uint8Array(total);
    pos = 0;
    for (i = 0; i < parts.length; i++) { out.set(parts[i], pos); pos += parts[i].length; }
    for (i = 0; i < central.length; i++) { out.set(central[i], pos); pos += central[i].length; }

    eocd = new DataView(out.buffer, pos, 22);
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(4, 0, true);
    eocd.setUint16(6, 0, true);
    eocd.setUint16(8, files.length, true);
    eocd.setUint16(10, files.length, true);
    eocd.setUint32(12, cdSize, true);
    eocd.setUint32(16, cdOffset, true);
    eocd.setUint16(20, 0, true);

    return out;
  }

  /* ---------- Build / download ---------- */
  function build(text) {
    var lines = numberedLines(text);
    if (!lines.length) return null;
    var bytes = zip([
      { name: "[Content_Types].xml", content: CONTENT_TYPES },
      { name: "_rels/.rels", content: ROOT_RELS },
      { name: "word/document.xml", content: documentXml(lines) },
      { name: "word/styles.xml", content: STYLES },
      { name: "word/_rels/document.xml.rels", content: DOC_RELS }
    ]);
    return { bytes: bytes, lines: lines };
  }

  function download(text, filename) {
    var result = build(text);
    if (!result) return false;
    var blob = new Blob([result.bytes], { type: MIME });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename || "transcript.docx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    return true;
  }

  global.STTDocx = {
    mime: MIME,
    crc32: crc32,
    paragraphs: numberedLines,
    build: build,
    download: download
  };

  /* ---------- Page wiring (export page only; defensive elsewhere) ---------- */
  var SAMPLE = [
    "[00:00] Speaker 1: Welcome back to the show. Today we are talking about how small teams plan a product launch.",
    "[00:06] Speaker 2: Thanks for having me. The first thing I tell founders is to write the announcement before building the feature.",
    "[00:15] Speaker 1: That sounds backwards. Why start with the announcement?",
    "[00:21] Speaker 2: Because if you cannot explain who it is for in two sentences, the feature is not ready to build.",
    "[00:32] Speaker 1: So the transcript becomes the plan.",
    "[00:37] Speaker 2: Exactly — and this sample shows one editable paragraph per line in Word."
  ].join("\n");

  function init() {
    var btn = document.getElementById("docxBtn");
    var sampleBtn = document.getElementById("docxSample");
    var source = document.getElementById("docxSource");
    var status = document.getElementById("docxStatus");
    if (!btn || !source || !status) return;

    function say(message) { status.textContent = message; }

    function refresh() {
      var n = numberedLines(source.value).length;
      say(n
        ? n + (n === 1 ? " line" : " lines") + " ready — each becomes one editable paragraph in Word, timestamp first. Nothing leaves this device."
        : "Paste at least one transcript line, then download. Nothing leaves this device.");
    }

    btn.addEventListener("click", function () {
      var n = numberedLines(source.value).length;
      if (!n) {
        say("There is nothing to download yet — paste a transcript line or load the sample.");
        source.focus();
        return;
      }
      if (download(source.value, "transcript.docx")) {
        say("Downloaded transcript.docx — " + n + (n === 1 ? " line" : " lines") +
          " in an editable Word document, generated in this browser tab.");
      } else {
        say("The DOCX file could not be built — paste a transcript line and try again.");
      }
    });

    if (sampleBtn) {
      sampleBtn.addEventListener("click", function () {
        source.value = SAMPLE;
        refresh();
        source.focus();
      });
    }

    source.addEventListener("input", refresh);
    refresh();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
