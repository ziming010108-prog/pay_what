function parseHeaderLines(headerText) {
  return headerText.split("\r\n").reduce((headers, line) => {
    const index = line.indexOf(":");
    if (index <= 0) return headers;
    const key = line.slice(0, index).trim().toLowerCase();
    headers[key] = line.slice(index + 1).trim();
    return headers;
  }, {});
}

function parseContentDisposition(value = "") {
  return value.split(";").reduce((result, part) => {
    const [rawKey, rawValue] = part.trim().split("=");
    if (!rawKey || rawValue === undefined) return result;
    result[rawKey] = rawValue.replace(/^"|"$/g, "");
    return result;
  }, {});
}

function findBoundary(contentType = "") {
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  return match ? match[1] || match[2] : "";
}

function splitBuffer(buffer, separator) {
  const parts = [];
  let start = 0;
  let index = buffer.indexOf(separator, start);
  while (index >= 0) {
    parts.push(buffer.slice(start, index));
    start = index + separator.length;
    index = buffer.indexOf(separator, start);
  }
  parts.push(buffer.slice(start));
  return parts;
}

function trimPartBuffer(buffer) {
  let start = 0;
  let end = buffer.length;
  if (buffer[start] === 13 && buffer[start + 1] === 10) start += 2;
  if (buffer[end - 2] === 13 && buffer[end - 1] === 10) end -= 2;
  if (buffer[start] === 45 && buffer[start + 1] === 45) return Buffer.alloc(0);
  if (buffer[end - 2] === 45 && buffer[end - 1] === 45) end -= 2;
  return buffer.slice(start, end);
}

function parseMultipartFormData(body, contentType) {
  const boundary = findBoundary(contentType);
  if (!boundary) throw new Error("缺少 multipart boundary");

  const boundaryBuffer = Buffer.from(`--${boundary}`);
  return splitBuffer(body, boundaryBuffer)
    .map(trimPartBuffer)
    .filter((part) => part.length > 0)
    .map((part) => {
      const divider = Buffer.from("\r\n\r\n");
      const dividerIndex = part.indexOf(divider);
      if (dividerIndex < 0) return null;
      const headers = parseHeaderLines(part.slice(0, dividerIndex).toString("utf8"));
      const disposition = parseContentDisposition(headers["content-disposition"]);
      return {
        headers,
        name: disposition.name || "",
        filename: disposition.filename || "",
        data: part.slice(dividerIndex + divider.length)
      };
    })
    .filter(Boolean);
}

function getMultipartField(parts, name) {
  const part = parts.find((item) => item.name === name);
  return part ? part.data.toString("utf8") : "";
}

function getMultipartFile(parts, name = "audio") {
  return parts.find((item) => item.name === name && item.filename) || null;
}

module.exports = {
  parseMultipartFormData,
  getMultipartField,
  getMultipartFile,
  findBoundary
};
