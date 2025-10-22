const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Path to employee images folder
const employeeImagesDir = path.join(__dirname, '../Nove_Frontend/src/assets/Employee Images');

// Function to normalize names for comparison
function normalizeName(name) {
  return name
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,]/g, '')
    .trim();
}

// Function to get image extension
function getImageExtension(filename) {
  const match = filename.match(/\.(jpg|jpeg|png|gif)$/i);
  return match ? match[1].toLowerCase() : null;
}

async function updateEmployeePhotos() {
  try {
    console.log('🔍 Reading employee images from:', employeeImagesDir);
    
    // Read all image files from the directory
    const files = fs.readdirSync(employeeImagesDir);
    const imageFiles = files.filter(file => 
      /\.(jpg|jpeg|png|gif)$/i.test(file) && !file.startsWith('.')
    );
    
    console.log(`📸 Found ${imageFiles.length} employee images:`, imageFiles);
    
    // Get all users from database
    const usersResult = await pool.query(
      `SELECT user_uuid, first_name, last_name, full_name, email, photo 
       FROM users 
       WHERE status = 'ACTIVE' 
       ORDER BY full_name`
    );
    
    console.log(`\n👥 Found ${usersResult.rows.length} active users in database\n`);
    
    // Create mapping between image files and users
    const updates = [];
    const imageMap = new Map();
    
    imageFiles.forEach(imageFile => {
      const nameWithoutExt = imageFile.replace(/\.(jpg|jpeg|png|gif)$/i, '');
      const normalizedImageName = normalizeName(nameWithoutExt);
      imageMap.set(normalizedImageName, imageFile);
    });
    
    // Match users with images
    for (const user of usersResult.rows) {
      const normalizedFullName = normalizeName(user.full_name);
      
      // Try to find matching image
      let matchedImage = null;
      
      // Direct match
      if (imageMap.has(normalizedFullName)) {
        matchedImage = imageMap.get(normalizedFullName);
      }
      
      // Try alternate formats
      if (!matchedImage) {
        // Try "FirstName LastName" format
        const altName1 = normalizeName(`${user.first_name} ${user.last_name}`);
        if (imageMap.has(altName1)) {
          matchedImage = imageMap.get(altName1);
        }
      }
      
      if (matchedImage) {
        // Use path relative to frontend public/static serving
        const photoPath = `/assets/Employee Images/${matchedImage}`;
        updates.push({
          user_uuid: user.user_uuid,
          full_name: user.full_name,
          email: user.email,
          current_photo: user.photo,
          new_photo: photoPath,
          image_file: matchedImage
        });
      } else {
        console.log(`⚠️  No image found for: ${user.full_name} (${user.email})`);
      }
    }
    
    console.log(`\n✅ Matched ${updates.length} employees with photos:\n`);
    
    // Show what will be updated
    updates.forEach((update, index) => {
      console.log(`${index + 1}. ${update.full_name}`);
      console.log(`   Email: ${update.email}`);
      console.log(`   Image: ${update.image_file}`);
      console.log(`   Path: ${update.new_photo}`);
      console.log(`   Current: ${update.current_photo || '(no photo)'}\n`);
    });
    
    // Perform updates
    console.log('💾 Updating database...\n');
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const update of updates) {
      try {
        const result = await pool.query(
          `UPDATE users 
           SET photo = $1,
               insert_ts = CURRENT_TIMESTAMP
           WHERE user_uuid = $2`,
          [update.new_photo, update.user_uuid]
        );
        
        if (result.rowCount > 0) {
          console.log(`✅ Updated ${update.full_name}`);
          successCount++;
        } else {
          console.log(`⚠️  No rows updated for ${update.full_name}`);
          errorCount++;
        }
      } catch (error) {
        console.error(`❌ Error updating ${update.full_name}:`, error.message);
        errorCount++;
      }
    }
    
    console.log(`\n📊 Summary:`);
    console.log(`   ✅ Successfully updated: ${successCount}`);
    console.log(`   ❌ Errors: ${errorCount}`);
    console.log(`   📸 Total images processed: ${imageFiles.length}`);
    console.log(`   👥 Total active users: ${usersResult.rows.length}`);
    
    // Show unmatched images
    const matchedImageNames = new Set(updates.map(u => u.image_file));
    const unmatchedImages = imageFiles.filter(img => !matchedImageNames.has(img));
    
    if (unmatchedImages.length > 0) {
      console.log(`\n⚠️  Unmatched images (${unmatchedImages.length}):`);
      unmatchedImages.forEach(img => console.log(`   - ${img}`));
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

// Run the script
console.log('🚀 Starting employee photo update script...\n');
updateEmployeePhotos()
  .then(() => {
    console.log('\n✨ Photo update completed!');
    process.exit(0);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
