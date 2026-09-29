const fs = require('fs');
const file = 'C:/project2/src/app/(main)/tai-xe/components/TaiXeFormModal.tsx';
let content = fs.readFileSync(file, 'utf8');

// Insert opening fieldset
content = content.replace(
  '<form id="taixe-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">',
  '<form id="taixe-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">\n          <fieldset disabled={isReadOnly} className="space-y-4">'
);

// Fix the footer (replace whatever footer is there with the dynamic one)
// We know it ends with FormModal
const footerRegex = /<div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">[\s\S]*?<\/div>\s*<\/FormModal>/;
const footerReplacement = \
      <div className="p-4 border-t bg-gray-50 flex justify-end gap-3 rounded-b-xl sticky bottom-0 z-10">
        {isReadOnly ? (
          <>
            <button type="button" onClick={() => setIsReadOnly(false)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
              Chỉnh sửa
            </button>
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Đóng</button>
          </>
        ) : (
          <>
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Hủy</button>
            <button type="submit" form="taixe-form" disabled={isSubmitting} className="px-4 py-2 bg-primary-600 text-white rounded-lg flex items-center gap-2">
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Lưu
            </button>
          </>
        )}
      </div>
    </FormModal>\;

content = content.replace(footerRegex, footerReplacement);

fs.writeFileSync(file, content, 'utf8');
