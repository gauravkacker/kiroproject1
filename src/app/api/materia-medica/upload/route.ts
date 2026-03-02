import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const metadata = JSON.parse(formData.get('metadata') as string);
    const textContent = formData.get('textContent') as string | null;

    if (!file) {
      return NextResponse.json(
        { success: false, message: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { success: false, message: 'Only PDF files are allowed' },
        { status: 400 }
      );
    }

    // Validate file size (max 100MB)
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, message: 'File size exceeds 100MB limit' },
        { status: 400 }
      );
    }

    // Generate unique book ID
    const bookId = `book-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Create directory if it doesn't exist
    const uploadDir = join(process.cwd(), 'public', 'materia-medica', 'books');
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Save file
    const fileName = `${bookId}.pdf`;
    const filePath = join(uploadDir, fileName);
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    console.log(`[Upload] File saved: ${fileName}`);

    // If text content is provided, process it
    if (textContent && textContent.trim().length > 0) {
      try {
        console.log(`[Upload] Processing provided text content for ${bookId}`);
        
        const { materiaMedicaBookPageDb, materiaMedicaSearchIndexDb } = await import('@/lib/db/database');
        const { buildSearchIndex } = await import('@/lib/pdf-processor');
        const { countWords } = await import('@/lib/pdf-utils-client');
        
        // Split text into pages (estimate ~2000 characters per page)
        const charsPerPage = 2000;
        const totalPages = Math.ceil(textContent.length / charsPerPage);
        
        console.log(`[Upload] Splitting text into ${totalPages} pages`);
        
        let totalIndices = 0;
        
        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
          const startIdx = (pageNum - 1) * charsPerPage;
          const endIdx = Math.min(pageNum * charsPerPage, textContent.length);
          const pageText = textContent.substring(startIdx, endIdx).trim();
          
          // Store page
          materiaMedicaBookPageDb.create({
            bookId,
            pageNumber: pageNum,
            text: pageText,
            wordCount: countWords(pageText),
            hasImages: false
          });
          
          // Build search indices
          const pageIndices = buildSearchIndex(bookId, pageNum, pageText);
          for (const index of pageIndices) {
            materiaMedicaSearchIndexDb.create({
              bookId,
              pageNumber: pageNum,
              word: index.word,
              positions: index.positions,
              frequency: index.frequency
            });
            totalIndices++;
          }
        }
        
        console.log(`[Upload] Processing complete: ${totalPages} pages, ${totalIndices} search indices`);
        
        return NextResponse.json({
          success: true,
          bookId,
          fileName,
          filePath: `materia-medica/books/${fileName}`,
          fileSize: file.size,
          totalPages,
          searchIndices: totalIndices,
          message: `File uploaded and processed successfully. Created ${totalPages} pages with ${totalIndices} searchable terms.`,
          processingStatus: 'completed',
          indexStatus: 'indexed'
        });
        
      } catch (processingError) {
        console.error('[Upload] Processing error:', processingError);
        
        return NextResponse.json({
          success: true,
          bookId,
          fileName,
          filePath: `materia-medica/books/${fileName}`,
          fileSize: file.size,
          message: 'File uploaded but text processing failed.',
          processingStatus: 'failed',
          processingError: String(processingError)
        });
      }
    } else {
      // No text content provided - just save the PDF
      return NextResponse.json({
        success: true,
        bookId,
        fileName,
        filePath: `materia-medica/books/${fileName}`,
        fileSize: file.size,
        message: 'PDF uploaded successfully. Please add text content to make it searchable.',
        processingStatus: 'pending',
        indexStatus: 'not_indexed'
      });
    }

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to upload file', error: String(error) },
      { status: 500 }
    );
  }
}
