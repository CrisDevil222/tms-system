const fs = require('fs');
const file = 'C:/project2/src/app/(main)/tai-xe/components/TaiXeFormModal.tsx';
let content = fs.readFileSync(file, 'utf8');

// Insert opening fieldset
content = content.replace(
  '<form id="taixe-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">',
  '<form id="taixe-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">\n          <fieldset disabled={isReadOnly} className="space-y-4">'
);

const footerRegex = /<div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">[\s\S]*?<\/div>\s*<\/FormModal>/;
const footerReplacement = 
      '<div className="p-4 border-t bg-gray-50 flex justify-end gap-3 rounded-b-xl sticky bottom-0 z-10">\n' +
      '  {isReadOnly ? (\n' +
      '    <>\n' +
      '      <button type="button" onClick={() => setIsReadOnly(false)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Chỉnh sửa</button>\n' +
      '      <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Đóng</button>\n' +
      '    </>\n' +
      '  ) : (\n' +
      '    <>\n' +
      '      <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Hủy</button>\n' +
      '      <button type="submit" form="taixe-form" disabled={isSubmitting} className="px-4 py-2 bg-primary-600 text-white rounded-lg flex items-center gap-2">\n' +
      '        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}\n' +
      '        Lưu\n' +
      '      </button>\n' +
      '    </>\n' +
      '  )}\n' +
      '</div>\n' +
      '</FormModal>';

content = content.replace(footerRegex, footerReplacement);

fs.writeFileSync(file, content, 'utf8');
