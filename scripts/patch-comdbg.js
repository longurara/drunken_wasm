const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/com.c';
let s = fs.readFileSync(p, 'utf8');
if (!s.includes('[comdbg]')) {
  s = s.replace(`    hosts[h] = host;
    ST32(o + 24, h);
    return o;`,
`    hosts[h] = host;
    ST32(o + 24, h);
    if (k->name[0] == 'I' && k->name[1] == 'M' && k->name[2] == 'F') host_log("[comdbg] new %s obj=%llx host=%u", k->name, (unsigned long long)o, h);
    return o;`);
  s = s.replace(`void com_free(uint64_t obj)
{
    uint32_t h = (uint32_t)LD32(obj + 24);`,
`void com_free(uint64_t obj)
{
    ComKind* ck_ = com_kind(obj);
    if (ck_ && ck_->name[0] == 'I' && ck_->name[1] == 'M' && ck_->name[2] == 'F') host_log("[comdbg] free %s obj=%llx", ck_->name, (unsigned long long)obj);
    uint32_t h = (uint32_t)LD32(obj + 24);`);
  fs.writeFileSync(p, s);
  console.log('patched com.c');
} else console.log('already');
