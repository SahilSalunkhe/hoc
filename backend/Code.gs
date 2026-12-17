/**
 * House of Creators — public read-only gallery endpoint.
 * Deploy as a Web App: Execute as Me; Who has access: Anyone.
 * Only use for files intentionally published in the public portfolio folders.
 */
const HOC_PHOTO_FOLDER_ID = '13bDy6TbTIDrT8M_Fa3mB61LOgapb1ddl';
const HOC_VIDEO_FOLDER_ID = '15kRaQSjxPfpkOxBA5xSB0zS8PEUkuQr5';
const HOC_METAADS_FOLDER_ID = '1h-Rs6N31tkpGeJjIrkjFdOhRo-vVf6ic';
const HOC_DEFAULT_LIMIT = 24;
const HOC_MAX_LIMIT = 60;

function doGet(e) {
  const params = (e && e.parameter) || {};
  const callback = String(params.callback || '');
  const type = String(params.type || '').toLowerCase();
  const offset = Math.max(0, parseInt(params.offset || '0', 10) || 0);
  const limit = Math.min(HOC_MAX_LIMIT, Math.max(1, parseInt(params.limit || HOC_DEFAULT_LIMIT, 10) || HOC_DEFAULT_LIMIT));
  let payload;
  try {
    if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) throw new Error('Missing or invalid JSONP callback.');
    const folders = {
      photos: { id: HOC_PHOTO_FOLDER_ID, allowed: ['image/'] },
      videos: { id: HOC_VIDEO_FOLDER_ID, allowed: ['video/'] },
      metaads: { id: HOC_METAADS_FOLDER_ID, allowed: ['image/', 'application/pdf'] }
    };
    const config = folders[type];
    if (!config) throw new Error('Gallery type must be photos, videos or metaads.');
    const folder = DriveApp.getFolderById(config.id);
    const files = [];
    const iterator = folder.getFiles();
    while (iterator.hasNext()) {
      const file = iterator.next();
      const mime = file.getMimeType();
      const allowed = config.allowed.some(prefix => mime && mime.indexOf(prefix) === 0);
      if (!allowed) continue;
      const id = file.getId();
      const created = file.getDateCreated();
      files.push({
        id: id,
        name: file.getName(),
        mimeType: mime,
        createdTime: created ? created.toISOString() : '',
        createdLabel: created ? Utilities.formatDate(created, Session.getScriptTimeZone(), 'dd MMM yyyy') : '',
        thumbnailUrl: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1200',
        fullUrl: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w2000',
        previewUrl: 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview',
        webViewUrl: file.getUrl(),
        isPortrait: false
      });
    }
    files.sort((a, b) => (b.createdTime || '').localeCompare(a.createdTime || ''));
    const page = files.slice(offset, offset + limit);
    payload = { ok: true, type: type, files: page, total: files.length, offset: offset, hasMore: offset + page.length < files.length };
  } catch (err) {
    payload = { ok: false, error: err && err.message ? err.message : String(err) };
  }
  return ContentService.createTextOutput(callback + '(' + JSON.stringify(payload) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
