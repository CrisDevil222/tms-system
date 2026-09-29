const fs = require('fs');

const files = [
  'C:/project2/src/app/(main)/xe/page.tsx',
  'C:/project2/src/app/(main)/tai-xe/page.tsx'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(
    'const [selectedItem, setSelectedItem] = useState<any>(null);',
    'const [selectedItem, setSelectedItem] = useState<any>(null);\n  const [isReadOnly, setIsReadOnly] = useState(false);'
  );
  
  // also add setIsReadOnly(true) on double click if we already added it somewhere?
  // wait, did I add onRowDoubleClick to XeTable/TaiXeTable?
  
  fs.writeFileSync(file, content, 'utf8');
});
