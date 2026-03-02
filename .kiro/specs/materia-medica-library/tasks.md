# Implementation Plan: Materia Medica Library - PDF Processing Fixes

## Overview

This implementation plan focuses on fixing critical issues with PDF text extraction and adding missing features. The core infrastructure (database, upload, search UI, PDF reader) is already in place. The main problems are: (1) PDF text extraction is generating mock data instead of real content, (2) PDF viewer doesn't highlight search terms, and (3) automatic processing during upload is not implemented.

## Tasks

- [x] 1. Install pdfjs-dist dependency
  - Run `npm install pdfjs-dist` to install the PDF.js library
  - Verify package.json includes pdfjs-dist
  - _Requirements: PDF text extraction functionality_

- [x] 2. Fix PDF text extraction to use real content
  - [x] 2.1 Update pdf-processor.ts to properly use pdfjs-dist
    - Fix the extractTextFromPDF function to correctly load and parse PDFs
    - Ensure text extraction works for all pages
    - Remove any mock/sample data generation code
    - Add proper error handling for corrupted or image-only pages
    - _Requirements: Extract 100% of text content from PDF pages_
  
  - [ ]* 2.2 Write unit tests for PDF extraction
    - Test extraction with sample PDF files
    - Test error handling for invalid PDFs
    - Verify page count accuracy
    - _Requirements: PDF text extraction functionality_

- [x] 3. Create PDF processing API endpoint
  - [x] 3.1 Implement /api/materia-medica/process route
    - Accept bookId and filePath parameters
    - Call extractTextFromPDF with the PDF file path
    - Build search indices from extracted text using buildSearchIndex
    - Return extracted pages and search indices
    - Handle errors gracefully with detailed error messages
    - _Requirements: PDF processing workflow, search index building_
  
  - [ ]* 3.2 Write integration tests for process endpoint
    - Test successful processing of valid PDFs
    - Test error handling for missing files
    - Test error handling for invalid book IDs
    - _Requirements: PDF processing workflow_

- [ ] 4. Checkpoint - Verify PDF extraction works
  - Test with a real medical PDF (Boericke, Kent, etc.)
  - Verify extracted text contains actual medical content
  - Search for medical terms like "aconite", "colitis", "anxiety"
  - Ensure search results show real content, not mock data
  - Ask the user if questions arise

- [x] 5. Implement automatic processing during upload
  - [x] 5.1 Update upload API to trigger processing
    - After saving PDF file, call the process endpoint
    - Store extracted pages in database (materiaMedicaBookPageDb)
    - Store search indices in database (materiaMedicaSearchIndexDb)
    - Update book status to 'completed' and indexStatus to 'indexed'
    - Handle processing errors and update book with error status
    - _Requirements: Upload-once, search-forever approach_
  
  - [x] 5.2 Add progress tracking for upload processing
    - Return processing status in upload response
    - Allow client to poll for processing completion
    - Display progress indicator in UI during processing
    - _Requirements: Real-time upload progress feedback_

- [x] 6. Implement PDF text highlighting in viewer
  - [x] 6.1 Create PDF viewer component with react-pdf or pdf.js
    - Replace simple iframe with proper PDF viewer component
    - Support page navigation (next, previous, jump to page)
    - Support zoom controls
    - Render PDF pages as canvas or text layer
    - _Requirements: Book-like reading experience with page navigation_
  
  - [x] 6.2 Add search term highlighting functionality
    - Accept search terms as props to BookReaderView
    - Highlight all occurrences of search terms with yellow background
    - Scroll to first highlighted term on page load
    - Support multiple search terms simultaneously
    - Use CSS class for highlights (e.g., bg-yellow-200)
    - _Requirements: Search results with highlighted matches_
  
  - [x] 6.3 Wire search results to open reader with highlights
    - Pass search keywords from ContentSearchResults to BookReaderView
    - Update handleOpenResult to include search terms
    - Ensure highlights appear when opening from search results
    - _Requirements: Search workflow integration_

- [ ] 7. Checkpoint - Test complete workflow
  - Upload a new PDF and verify automatic processing
  - Search for medical terms and verify real content appears
  - Click search result and verify PDF opens at correct page
  - Verify search terms are highlighted with yellow background
  - Test with multiple search terms
  - Ensure all tests pass, ask the user if questions arise

- [ ] 8. Clean up and optimize
  - [ ] 8.1 Remove mock data generation code
    - Delete generateSamplePageContent function from pdf-processor.ts
    - Remove any references to sample/mock data
    - Clean up unused imports
    - _Requirements: Production-ready code_
  
  - [ ] 8.2 Add loading states and error messages
    - Show spinner during PDF processing
    - Display error messages if processing fails
    - Add retry mechanism for failed processing
    - _Requirements: User feedback and error handling_
  
  - [ ]* 8.3 Optimize search index performance
    - Add database indices for faster queries
    - Implement pagination for large result sets
    - Cache frequently searched terms
    - _Requirements: Fast search performance (< 100ms)_

- [ ] 9. Final checkpoint - End-to-end testing
  - Test with multiple PDF books
  - Verify search works across all books
  - Test edge cases (empty pages, special characters, large files)
  - Verify PDF highlighting works correctly
  - Ensure all tests pass, ask the user if questions arise

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- The core infrastructure (database schema, UI components, search logic) is already implemented
- Focus is on fixing PDF extraction and adding highlighting functionality
- pdfjs-dist is already added to package.json but needs `npm install` to be run
- Current mock data in generateSamplePageContent should be removed after real extraction works
- PDF viewer currently uses iframe which doesn't support highlighting - needs proper PDF.js integration
- Search functionality is working but shows generic content because extraction is broken
