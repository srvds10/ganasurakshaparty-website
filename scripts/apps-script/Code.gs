/**
 * Gana Suraksha Party – website upload receiver (Google Apps Script)
 *
 * Receives PDF / JPEG files from https://ganasurakshaparty.org/upload.html,
 * saves them to a Google Drive folder and emails a notification.
 * Setup steps are in README.md ("Upload page").
 */

// ---- Settings -------------------------------------------------------------
var FOLDER_NAME   = 'GSP Website Uploads';        // Drive folder (created if missing)
var NOTIFY_EMAIL  = 'ganasurakshaparty@gmail.com'; // who gets the "new upload" email ('' = none)
var MAX_FILES     = 5;
var MAX_FILE_MB   = 10;
var MAX_TOTAL_MB  = 20;
var MAX_PER_HOUR  = 60;                            // simple flood protection (all visitors)
// ---------------------------------------------------------------------------

var ALLOWED = {
  'application/pdf': { ext: 'pdf', magic: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  'image/jpeg':      { ext: 'jpg', magic: [0xFF, 0xD8, 0xFF] }
};

function doGet() {
  return json_({ ok: true, service: 'GSP upload receiver' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    if (data.website) return json_({ ok: true }); // honeypot filled in: silently ignore bots

    var name    = clean_(data.name, 100);
    var contact = clean_(data.contact, 120);
    var message = clean_(data.message, 2000, true);
    var files   = Array.isArray(data.files) ? data.files : [];

    if (!name || !contact) return json_({ ok: false, error: 'Please enter your name and phone or email.' });
    if (!files.length)     return json_({ ok: false, error: 'Please choose at least one file.' });
    if (files.length > MAX_FILES) return json_({ ok: false, error: 'You can send up to ' + MAX_FILES + ' files at a time.' });

    lock.waitLock(20000);
    if (!underRateLimit_()) return json_({ ok: false, error: 'Too many uploads right now. Please try again in an hour, or email us.' });

    // Decode and check every file before saving anything.
    var blobs = [], total = 0;
    for (var i = 0; i < files.length; i++) {
      var f = files[i] || {};
      var rule = ALLOWED[f.type];
      if (!rule) return json_({ ok: false, error: 'Only PDF and JPEG files are accepted.' });
      var bytes = Utilities.base64Decode(String(f.data || ''));
      if (!bytes.length) return json_({ ok: false, error: 'A file was empty.' });
      if (bytes.length > MAX_FILE_MB * 1024 * 1024) return json_({ ok: false, error: 'Each file must be under ' + MAX_FILE_MB + ' MB.' });
      for (var m = 0; m < rule.magic.length; m++) {
        if ((bytes[m] & 0xFF) !== rule.magic[m]) return json_({ ok: false, error: 'A file does not look like a real PDF or JPEG.' });
      }
      total += bytes.length;
      var base = clean_(String(f.name || 'file').replace(/\.[^.]*$/, ''), 80).replace(/[^\w\- ]+/g, '_') || 'file';
      blobs.push(Utilities.newBlob(bytes, f.type, base + '.' + rule.ext));
    }
    if (total > MAX_TOTAL_MB * 1024 * 1024) return json_({ ok: false, error: 'Files together must be under ' + MAX_TOTAL_MB + ' MB.' });

    // One sub-folder per submission: "2026-12-19 18-30 – Name"
    var stamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH-mm');
    var sub = rootFolder_().createFolder(stamp + ' – ' + name.replace(/[\\/:*?"<>|]+/g, '_'));
    var saved = blobs.map(function (b) { return sub.createFile(b).getName(); });
    sub.createFile('details.txt',
      'Name: ' + name + '\nContact: ' + contact + '\nReceived: ' + stamp + ' IST\n\nMessage:\n' + (message || '-') + '\n',
      MimeType.PLAIN_TEXT);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: 'New website upload from ' + name + ' (' + saved.length + ' file' + (saved.length > 1 ? 's' : '') + ')',
        body: 'Name: ' + name + '\nContact: ' + contact + '\n\nMessage:\n' + (message || '-') +
              '\n\nFiles:\n- ' + saved.join('\n- ') + '\n\nOpen folder: ' + sub.getUrl()
      });
    }
    return json_({ ok: true, files: saved.length });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Sorry, something went wrong. Please try again or email us.' });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

function rootFolder_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function underRateLimit_() {
  var cache = CacheService.getScriptCache();
  var key = 'uploads-' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
  var n = Number(cache.get(key) || 0);
  if (n >= MAX_PER_HOUR) return false;
  cache.put(key, String(n + 1), 3700);
  return true;
}

function clean_(v, max, keepNewlines) {
  var re = keepNewlines ? /[\u0000-\u0009\u000b-\u001f\u007f]+/g : /[\u0000-\u001f\u007f]+/g;
  return String(v == null ? '' : v).replace(re, ' ').trim().slice(0, max);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Run this once from the editor (▶ Run) to grant Drive + Gmail permission and create the folder.
function setup() {
  Logger.log('Upload folder: ' + rootFolder_().getUrl());
}
