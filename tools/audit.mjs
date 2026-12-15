// 遊ぶ人の目に触れる術式の総点検（中身は src/core/audit.js）
// node tools/audit.mjs
import { auditAll } from '../src/core/audit.js';
const { rows, bad } = auditAll();
console.log(rows.join('\n'));
console.log(bad ? `直す所 ${bad}` : '問題なし');
process.exitCode = bad ? 1 : 0;
