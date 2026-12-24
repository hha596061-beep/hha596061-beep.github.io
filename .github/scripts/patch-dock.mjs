import fs from 'node:fs'

/* no-op：本轮覆写已完成（v5），保留入口以免 workflow 报错。 */
const log = ['patch-dock: no-op (nothing to sync from v5)']
fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')
console.log(log[0])
