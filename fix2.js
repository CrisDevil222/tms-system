const fs = require('fs');
let text = fs.readFileSync('c:/project2/src/app/(main)/lo-hang/components/LoHangTable.tsx', 'utf8');

text = text.split('className="overflow-x-auto rounded-lg border border-gray-200 bg-white"').join('className="w-full rounded-lg border border-gray-200 bg-white"');

fs.writeFileSync('c:/project2/src/app/(main)/lo-hang/components/LoHangTable.tsx', text, 'utf8');