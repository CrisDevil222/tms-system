const fs = require('fs');
const path = 'C:/project2/src/app/api/users/route.ts';
let content = fs.readFileSync(path, 'utf8');
content = content.replace('} catch (error) {', '} catch (error) { console.error("API POST USER ERROR:", error);');
fs.writeFileSync(path, content, 'utf8');
