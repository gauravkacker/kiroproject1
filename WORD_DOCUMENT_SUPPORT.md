# Word Document Support for Materia Medica Library

## Overview

The Materia Medica Library now supports uploading Word documents (.docx) in addition to PDFs. Word documents provide significant advantages over PDFs for medical reference materials.

## Advantages of Word Documents

### ✅ Formatting Preservation
- Bold, italics, underline formatting is preserved
- Heading hierarchy is maintained
- Tables and lists are properly structured
- Font styles and colors are retained

### ✅ Better Searchability
- No OCR needed - text is already digital
- Instant indexing without processing delays
- Section-wise search capability
- More accurate search results

### ✅ Structured Content
- Clear medicine names and sections
- Hierarchical organization (Heading 1, 2, 3, etc.)
- Easy to extract and organize by section
- Better for building searchable indices

### ✅ No OCR Required
- Eliminates OCR processing time
- No OCR errors or misrecognitions
- Instant availability after upload
- Smaller file sizes

## How to Use

### Uploading a Word Document

1. Go to **Materia Medica Library** → **Upload Book**
2. Select **"PDF or Word File (Optional)"**
3. Choose your .docx file
4. Fill in Title and Author
5. Click **Upload**

### Document Structure Requirements

For best results, structure your Word document as follows:

```
MEDICINE NAME (e.g., ARNICA MONTANA)
  MIND
    Content about mental symptoms...
  HEAD
    Content about head symptoms...
  CHEST
    Content about chest symptoms...
  MODALITIES
    WORSE
      Content...
    BETTER
      Content...

NEXT MEDICINE NAME
  MIND
    Content...
  ...
```

### Supported Sections

The system automatically recognizes these standard materia medica sections:

- MIND
- HEAD, EYES, EARS, NOSE, FACE, MOUTH, THROAT
- STOMACH, ABDOMEN, RECTUM, STOOL, URINARY
- MALE, FEMALE
- RESPIRATORY, CHEST, HEART
- BACK, EXTREMITIES, SKIN
- SLEEP, FEVER, GENERALITIES
- MODALITIES (WORSE, BETTER)
- RELATIONS, DOSE, CLINICAL, COMPARE
- COMPLEMENTARY, ANTIDOTES

## Features

### Automatic Processing

When you upload a Word document:

1. **Text Extraction** - All text is extracted while preserving structure
2. **Medicine Detection** - Medicines are automatically identified
3. **Section Parsing** - Content is organized by sections
4. **Index Building** - Searchable index is created automatically
5. **Formatting Preservation** - Original formatting is stored

### Search Capabilities

#### Full-Text Search
Search across all medicines and sections:
- "fever" - finds all mentions of fever
- "arnica" - finds all Arnica-related content

#### Section-Wise Search
Search within specific sections:
- "MIND" section only
- "MODALITIES" section only
- "WORSE" conditions only

#### Medicine-Specific Search
Find specific medicines:
- "Arnica Montana"
- "Nux Vomica"

### Reader Features

When reading a Word document book:

1. **Formatted Display** - See original formatting
2. **Section Navigation** - Jump to specific sections
3. **Highlighting** - Highlight important text
4. **Bookmarks** - Save important passages
5. **Search Within Book** - Find text in current book

## Technical Details

### File Format Support

- **.docx** - Microsoft Word 2007+ (recommended)
- **.doc** - Microsoft Word 97-2003 (supported)

### File Size Limits

- Maximum file size: 100 MB
- Recommended: Under 50 MB for optimal performance

### Processing

- **Instant Processing** - No waiting for OCR
- **Automatic Indexing** - Search index built immediately
- **Memory Efficient** - Optimized for large documents

## Installation

### Required Dependencies

```bash
npm install docx-parser
```

Or if using yarn:

```bash
yarn add docx-parser
```

### Optional: Better HTML Conversion

For enhanced HTML formatting:

```bash
npm install mammoth
```

## Troubleshooting

### Document Not Processing

**Problem**: Word document uploaded but not showing content

**Solution**:
1. Ensure document is in .docx format (not .doc)
2. Check file size (must be under 100 MB)
3. Try re-uploading the file
4. Use "Fix Search" button to reprocess

### Search Not Working

**Problem**: Can't find text in Word document

**Solution**:
1. Ensure document was fully processed (check status)
2. Try searching with different keywords
3. Check if text is in a table (may need special handling)
4. Use "Fix Search" to rebuild index

### Formatting Lost

**Problem**: Formatting not showing in reader

**Solution**:
1. This is expected - focus is on searchability
2. Original formatting is preserved in database
3. Future reader updates will show more formatting

## Best Practices

### Document Preparation

1. **Use Clear Headings** - Use Heading 1 for medicines, Heading 2 for sections
2. **Consistent Formatting** - Keep formatting consistent throughout
3. **Organize by Medicine** - One medicine per section
4. **Use Standard Sections** - Use recognized section names
5. **Avoid Tables** - Use plain text for better parsing

### Naming Conventions

- Use full medicine names (e.g., "ARNICA MONTANA" not "Arnica")
- Use uppercase for medicine names
- Use standard section names from materia medica

### File Organization

- One book per file
- Group related medicines together
- Include index at beginning (optional)
- Add author and publication info

## Examples

### Simple Structure

```
ARNICA MONTANA

MIND
Arnica is useful for mental shock and fear.

HEAD
Soreness of scalp, especially from blows.

CHEST
Soreness of chest from trauma.

MODALITIES
WORSE: Touch, movement, heat
BETTER: Rest, lying down
```

### Complex Structure

```
ARNICA MONTANA - LEOPARD'S BANE

MIND
Arnica is useful for mental shock and fear.
Patient is anxious about health.

HEAD
Soreness of scalp, especially from blows.
Headache from trauma.

MODALITIES
WORSE
- Touch
- Movement
- Heat
- Exertion

BETTER
- Rest
- Lying down
- Cold applications

RELATIONS
Complementary: Aconite, Hypericum
Antidotes: Camphor, Opium
```

## Future Enhancements

Planned improvements:

- [ ] Table support in Word documents
- [ ] Image extraction from documents
- [ ] Better HTML formatting in reader
- [ ] Section-wise bookmarking
- [ ] Export to PDF with formatting
- [ ] Batch document processing

## Support

For issues or questions:

1. Check this guide first
2. Review troubleshooting section
3. Check application logs
4. Contact support with document sample

## Migration from PDF

If you have PDFs you want to convert:

1. Use online PDF to Word converter
2. Clean up formatting
3. Organize by medicine
4. Upload as Word document

This will give you all the benefits of Word document support!
