const fs = require('fs');
const GEN = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const p = GEN + 'funcs_0675.c';
let s = fs.readFileSync(p, 'latin1');
const anchor = '    host_log("[probe] >F_5d993f0");\n';
if (!s.includes(anchor)) { console.log('anchor not found'); process.exit(1); }
if (s.includes('arg%d utf16')) { console.log('already patched'); process.exit(0); }
const block = `    {
        uint64_t pa_[4]; pa_[0] = R(1); pa_[1] = R(2); pa_[2] = R(8); pa_[3] = R(9);
        host_log("[probe] F_5d993f0 args: %llx %llx %llx %llx", (unsigned long long)pa_[0], (unsigned long long)pa_[1], (unsigned long long)pa_[2], (unsigned long long)pa_[3]);
        for (int ci_ = 0; ci_ < 4; ci_++) {
            for (int depth_ = 0; depth_ < 2; depth_++) {
                uint64_t q_ = pa_[ci_];
                if (depth_ == 1) { if (q_ < 0x10000 || q_ >= 0xF0000000ull) break; q_ = LD64(q_); }
                if (q_ < 0x10000 || q_ >= 0xF0000000ull) continue;
                char b_[200]; int n_ = 0;
                for (int k_ = 0; k_ < 60; k_++) { uint16_t ch_ = (uint16_t)LD16(q_ + 2ull * k_); if (!ch_) break; b_[n_++] = (ch_ >= 32 && ch_ < 127) ? (char)ch_ : '?'; }
                b_[n_] = 0;
                if (n_ >= 3) host_log("[probe]   arg%d depth%d utf16: %s", ci_, depth_, b_);
            }
        }
    }
`;
s = s.replace(anchor, anchor + block);
fs.writeFileSync(p, s, 'latin1');
console.log('patched F_5d993f0 args dump');
