const XLSX = require('xlsx');
const path = require('path');

// Read the Excel file
const excelFilePath = path.join(__dirname, '../../../attached_assets/Project (project.project)_1760004120250.xlsx');
console.log('📁 Reading Excel file:', excelFilePath);

const workbook = XLSX.readFile(excelFilePath);

console.log('\n📊 Worksheets in file:');
workbook.SheetNames.forEach((name, index) => {
  console.log(`  ${index + 1}. ${name}`);
});

// Check each sheet
workbook.SheetNames.forEach((sheetName) => {
  console.log(`\n\n📋 Sheet: "${sheetName}"`);
  console.log('='.repeat(50));
  
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
  
  console.log(`Total rows: ${data.length}`);
  
  if (data.length > 0) {
    console.log('\n🔑 Column names:');
    const columns = Object.keys(data[0]);
    columns.forEach((col, index) => {
      console.log(`  ${index + 1}. "${col}"`);
    });
    
    console.log('\n📝 First 3 rows of data:');
    data.slice(0, 3).forEach((row, index) => {
      console.log(`\nRow ${index + 1}:`);
      console.log(JSON.stringify(row, null, 2));
    });
  }
});
