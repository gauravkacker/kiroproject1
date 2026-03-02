"use client";

import React, { useState, useEffect } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export default function MateriaMedicaPage() {
  const [books, setBooks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeView, setActiveView] = useState<'library' | 'upload' | 'reader'>('library');
  const [selectedBook, setSelectedBook] = useState<any>(null);

  useEffect(() => {
    loadBooks();
  }, []);

  const loadBooks = async () => {
    setIsLoading(true);
    try {
      const { materiaMedicaBookDb } = await import('@/lib/db/database');
      const allBooks = materiaMedicaBookDb.getAll();
      console.log('Loaded books:', allBooks.length);
      setBooks(allBooks);
    } catch (error) {
      console.error('Failed to load books:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadComplete = () => {
    setActiveView('library');
    loadBooks();
  };

  const handleOpenBook = (book: any) => {
    setSelectedBook(book);
    setActiveView('reader');
  };

  const handleCloseReader = () => {
    setSelectedBook(null);
    setActiveView('library');
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 transition-all duration-300 ml-64">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Materia Medica Library</h1>
              <p className="text-gray-600">Upload, read, and search homeopathy reference books</p>
            </div>
            <div className="flex gap-3">
              <Button
                variant={activeView === 'library' ? 'primary' : 'secondary'}
                onClick={() => setActiveView('library')}
              >
                📚 Library
              </Button>
              <Button
                variant={activeView === 'upload' ? 'primary' : 'secondary'}
                onClick={() => setActiveView('upload')}
              >
                ⬆️ Upload Book
              </Button>
            </div>
          </div>

          {/* Content */}
          {activeView === 'library' ? (
            <LibraryView books={books} isLoading={isLoading} onRefresh={loadBooks} onOpenBook={handleOpenBook} />
          ) : activeView === 'upload' ? (
            <UploadView onUploadComplete={handleUploadComplete} />
          ) : (
            <BookReaderView book={selectedBook} onClose={handleCloseReader} searchKeywords={selectedBook?.searchKeywords || []} />
          )}
        </div>
      </main>
    </div>
  );
}
// Library View Component
function LibraryView({ books, isLoading, onRefresh, onOpenBook }: any) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMode, setSearchMode] = useState<'books' | 'content' | 'ai'>('books');
  const [isFixingSearch, setIsFixingSearch] = useState(false);
  const [testResults, setTestResults] = useState<string>('');
  const [fixProgress, setFixProgress] = useState<{ current: number; total: number; stage: string }>({ current: 0, total: 0, stage: '' });
  const [aiSearchData, setAiSearchData] = useState<any>(null);


  // Intelligent search function (client-side, FREE - no API costs!)
  const performIntelligentSearch = (query: string, allBooks: any[]) => {
    const lowerQuery = query.toLowerCase();
    
    // Common homeopathic terms
    const medicineKeywords = ['aconite', 'aconitum', 'arnica', 'arsenicum', 'belladonna', 'bryonia', 'calcarea', 'carbo', 'chamomilla', 'china', 'colocynthis', 'gelsemium', 'hepar', 'ignatia', 'ipecac', 'kali', 'lachesis', 'lycopodium', 'mercurius', 'natrum', 'nux', 'phosphorus', 'pulsatilla', 'rhus', 'sepia', 'silica', 'sulphur', 'thuja', 'veratrum'];
    const symptomKeywords = ['fever', 'headache', 'pain', 'anxiety', 'nausea', 'vomiting', 'diarrhea', 'cough', 'cold', 'insomnia', 'restless', 'weakness', 'fatigue', 'dizzy', 'burning', 'aching', 'throbbing'];
    
    const queryWords = lowerQuery.split(/\s+/).filter(w => w.length > 2);
    const foundMedicines = medicineKeywords.filter(med => lowerQuery.includes(med));
    const foundSymptoms = symptomKeywords.filter(sym => lowerQuery.includes(sym));
    const searchTerms = [...new Set([...queryWords, ...foundMedicines, ...foundSymptoms])];
    
    console.log('[AI Search] Terms:', searchTerms, 'Medicines:', foundMedicines, 'Symptoms:', foundSymptoms);
    
    const results: any[] = [];
    const charsPerPage = 2000;
    
    for (const book of allBooks) {
      const bookData = book as any;
      if (!bookData.fullText) continue;
      
      const fullText = bookData.fullText;
      const totalPages = Math.ceil(fullText.length / charsPerPage);
      
      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        const startIdx = (pageNum - 1) * charsPerPage;
        const endIdx = Math.min(pageNum * charsPerPage, fullText.length);
        const pageText = fullText.substring(startIdx, endIdx);
        const lowerPageText = pageText.toLowerCase();
        
        let matchCount = 0;
        let medicineBoost = 0;
        let symptomBoost = 0;
        const matchedTerms: string[] = [];
        
        for (const term of searchTerms) {
          if (lowerPageText.includes(term)) {
            matchCount++;
            matchedTerms.push(term);
            if (foundMedicines.includes(term)) medicineBoost += 10;
            if (foundSymptoms.includes(term)) symptomBoost += 5;
          }
        }
        
        if (matchCount > 0) {
          let snippet = '';
          const firstTerm = matchedTerms[0];
          const termIndex = lowerPageText.indexOf(firstTerm);
          
          if (termIndex !== -1) {
            const snippetStart = Math.max(0, termIndex - 100);
            const snippetEnd = Math.min(pageText.length, termIndex + 100);
            snippet = pageText.substring(snippetStart, snippetEnd);
            if (snippetStart > 0) snippet = '...' + snippet;
            if (snippetEnd < pageText.length) snippet = snippet + '...';
            matchedTerms.forEach(term => {
              const regex = new RegExp(`(${term})`, 'gi');
              snippet = snippet.replace(regex, '**$1**');
            });
          }
          
          const relevanceScore = Math.min((matchCount / searchTerms.length) * 100 + medicineBoost + symptomBoost, 100);
          
          results.push({
            bookId: bookData.id,
            bookTitle: bookData.title,
            bookAuthor: bookData.author,
            pageNumber: pageNum,
            snippet,
            relevanceScore,
            matchCount
          });
        }
      }
    }
    
    results.sort((a, b) => b.relevanceScore - a.relevanceScore);
    return results.slice(0, 50);
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);

    try {
      if (searchMode === 'books') {
        const { materiaMedicaBookDb } = await import('@/lib/db/database');
        const results = materiaMedicaBookDb.search(query);
        setSearchResults(results);
      } else if (searchMode === 'ai') {
        // AI semantic search using Groq API
        console.log('AI Search for:', query);
        
        const startTime = Date.now();
        
        // Get all books from client database
        const { materiaMedicaBookDb } = await import('@/lib/db/database');
        const allBooks = materiaMedicaBookDb.getAll();
        
        if (allBooks.length === 0) {
          console.log('[AI Search] No books found in database');
          setSearchResults([]);
          setAiSearchData(null);
          return;
        }
        
        // Get API key from localStorage (same as prescription parsing)
        const aiSettings = localStorage.getItem('aiParsingSettings');
        let apiKey = '';
        if (aiSettings) {
          try {
            const parsed = JSON.parse(aiSettings);
            apiKey = parsed.apiKey || '';
          } catch (e) {
            console.error('[AI Search] Failed to parse AI settings:', e);
          }
        }
        
        // Call Groq API endpoint
        const response = await fetch('/api/materia-medica/ai-search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, books: allBooks, apiKey })
        });
        
        const data = await response.json();
        
        const searchTime = Date.now() - startTime;
        console.log(`[AI Search] Returned ${data.results?.length || 0} results in ${searchTime}ms`);
        console.log('[AI Search] Full response:', data);
        console.log('[AI Search] AI Data:', {
          interpretation: data.interpretation,
          answer: data.answer,
          suggestedMedicines: data.suggestedMedicines,
          recommendations: data.recommendations,
          aiPowered: data.aiPowered
        });
        
        if (data.success) {
          setSearchResults(data.results || []);
          setAiSearchData({
            interpretation: data.interpretation,
            answer: data.answer,
            suggestedMedicines: data.suggestedMedicines || [],
            recommendations: data.recommendations,
            aiPowered: data.aiPowered
          });
          console.log('[AI Search] State updated with AI data');
        } else {
          setSearchResults([]);
          setAiSearchData(null);
          console.log('[AI Search] Search failed:', data.message);
        }
      } else {
        // Client-side content search in fullText
        const { materiaMedicaBookDb } = await import('@/lib/db/database');
        const { normalizeText } = await import('@/lib/pdf-utils-client');
        
        console.log('Searching content for:', query);
        
        const startTime = Date.now();
        
        // Normalize and tokenize query
        const normalizedQuery = normalizeText(query);
        const keywords = normalizedQuery.split(' ').filter(k => k.length > 0);
        
        console.log('[Search] Keywords:', keywords);
        
        // Get all books
        const allBooks = materiaMedicaBookDb.getAll();
        const results: any[] = [];
        
        const charsPerPage = 2000;
        
        // Search in each book's fullText
        for (const book of allBooks) {
          const bookData = book as any;
          
          if (!bookData.fullText) continue;
          
          const fullText = bookData.fullText.toLowerCase();
          const totalPages = Math.ceil(bookData.fullText.length / charsPerPage);
          
          // Find all occurrences of keywords
          for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
            const startIdx = (pageNum - 1) * charsPerPage;
            const endIdx = Math.min(pageNum * charsPerPage, bookData.fullText.length);
            const pageText = bookData.fullText.substring(startIdx, endIdx);
            const lowerPageText = pageText.toLowerCase();
            
            // Check if any keyword is in this page
            let matchCount = 0;
            const matchedKeywords: string[] = [];
            
            for (const keyword of keywords) {
              if (lowerPageText.includes(keyword)) {
                matchCount++;
                matchedKeywords.push(keyword);
              }
            }
            
            if (matchCount > 0) {
              // Generate snippet
              let snippet = '';
              const firstKeyword = matchedKeywords[0];
              const keywordIndex = lowerPageText.indexOf(firstKeyword);
              
              if (keywordIndex !== -1) {
                const snippetStart = Math.max(0, keywordIndex - 100);
                const snippetEnd = Math.min(pageText.length, keywordIndex + 100);
                snippet = pageText.substring(snippetStart, snippetEnd);
                
                if (snippetStart > 0) snippet = '...' + snippet;
                if (snippetEnd < pageText.length) snippet = snippet + '...';
                
                // Highlight keywords
                matchedKeywords.forEach(kw => {
                  const regex = new RegExp(`(${kw})`, 'gi');
                  snippet = snippet.replace(regex, '**$1**');
                });
              }
              
              const wordCount = pageText.trim().split(/\s+/).length;
              const relevanceScore = (matchCount / keywords.length) * 100;
              
              results.push({
                bookId: bookData.id,
                bookTitle: bookData.title,
                bookAuthor: bookData.author,
                pageNumber: pageNum,
                snippet,
                relevanceScore,
                matchCount
              });
            }
          }
        }
        
        console.log(`[Search] Found ${results.length} results`);
        
        // Sort by relevance score (descending)
        results.sort((a, b) => b.relevanceScore - a.relevanceScore);
        
        // Limit results
        const limitedResults = results.slice(0, 50);
        
        const searchTime = Date.now() - startTime;
        
        console.log(`[Search] Returning ${limitedResults.length} results in ${searchTime}ms`);
        
        setSearchResults(limitedResults);
      }
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleFixSearch = async () => {
    if (isFixingSearch) return;
    
    setIsFixingSearch(true);
    setFixProgress({ current: 0, total: 10, stage: 'Initializing...' });
    
    try {
      const { materiaMedicaBookDb, materiaMedicaBookPageDb, materiaMedicaSearchIndexDb } = await import('@/lib/db/database');
      
      setFixProgress({ current: 1, total: 10, stage: 'Loading books...' });
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const allBooks = materiaMedicaBookDb.getAll();
      console.log('Found books:', allBooks.length);
      
      if (allBooks.length === 0) {
        alert('No books found! Please upload a book first.');
        setIsFixingSearch(false);
        return;
      }
      
      setFixProgress({ current: 2, total: 10, stage: 'Clearing old pages...' });
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Clear existing pages in batches
      const allPages = materiaMedicaBookPageDb.getAll();
      const pageBatchSize = 100;
      for (let i = 0; i < allPages.length; i += pageBatchSize) {
        const batch = allPages.slice(i, i + pageBatchSize);
        batch.forEach((page: any) => {
          materiaMedicaBookPageDb.delete(page.id);
        });
        await new Promise(resolve => setTimeout(resolve, 1));
      }
      
      setFixProgress({ current: 2.5, total: 10, stage: 'Clearing old indices...' });
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Clear existing indices in batches
      const allIndices = materiaMedicaSearchIndexDb.getAll();
      const indexBatchSize = 500;
      for (let i = 0; i < allIndices.length; i += indexBatchSize) {
        const batch = allIndices.slice(i, i + indexBatchSize);
        batch.forEach((index: any) => {
          materiaMedicaSearchIndexDb.delete(index.id);
        });
        
        const progress = Math.round((i / allIndices.length) * 100);
        setFixProgress({ 
          current: 2.5, 
          total: 10, 
          stage: `Clearing old indices... (${progress}%)` 
        });
        
        await new Promise(resolve => setTimeout(resolve, 1));
      }
      
      let totalIndices = 0;
      let processedBooks = 0;
      
      for (const book of allBooks) {
        const bookData = book as any;
        
        setFixProgress({ 
          current: 3 + Math.round((processedBooks / allBooks.length) * 4), 
          total: 10, 
          stage: `Extracting text from ${bookData.title}...` 
        });
        await new Promise(resolve => setTimeout(resolve, 10));
        
        console.log(`[Fix Search] Processing book: ${bookData.title}`);
        
        try {
          // Call the process API to extract real PDF text AND build indices on server
          const response = await fetch('/api/materia-medica/process', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              bookId: bookData.id,
              filePath: bookData.filePath,
              includeText: true,
              buildIndices: true
            })
          });
          
          const data = await response.json();
          
          if (!data.success) {
            console.error(`[Fix Search] Failed to process ${bookData.title}:`, data.message);
            alert(`Failed to process ${bookData.title}: ${data.message}`);
            continue;
          }
          
          console.log(`[Fix Search] Extracted ${data.pages.length} pages with ${data.searchIndices?.length || 0} indices`);
          
          setFixProgress({ 
            current: 7 + Math.round((processedBooks / allBooks.length) * 2), 
            total: 10, 
            stage: `Storing pages for ${bookData.title}...` 
          });
          await new Promise(resolve => setTimeout(resolve, 10));
          
          // Store pages (in batches to avoid UI freeze)
          const pageBatchSize = 50;
          for (let i = 0; i < data.pages.length; i += pageBatchSize) {
            const batch = data.pages.slice(i, i + pageBatchSize);
            
            for (const page of batch) {
              materiaMedicaBookPageDb.create({
                bookId: bookData.id,
                pageNumber: page.pageNumber,
                text: page.text,
                wordCount: page.wordCount,
                hasImages: page.hasImages || false
              });
            }
            
            await new Promise(resolve => setTimeout(resolve, 1));
          }
          
          // Store search indices (in batches)
          if (data.searchIndices) {
            const indexBatchSize = 500;
            for (let i = 0; i < data.searchIndices.length; i += indexBatchSize) {
              const batch = data.searchIndices.slice(i, i + indexBatchSize);
              
              for (const index of batch) {
                materiaMedicaSearchIndexDb.create(index);
                totalIndices++;
              }
              
              // Update progress
              const progress = Math.round((i / data.searchIndices.length) * 100);
              setFixProgress({ 
                current: 9, 
                total: 10, 
                stage: `Indexing ${bookData.title}... (${progress}%)` 
              });
              
              await new Promise(resolve => setTimeout(resolve, 1));
            }
          }
          
          // Update book status
          materiaMedicaBookDb.update(bookData.id, {
            totalPages: data.totalPages,
            processingStatus: 'completed',
            indexStatus: 'indexed'
          });
          
          processedBooks++;
          
        } catch (error) {
          console.error(`[Fix Search] Error processing ${bookData.title}:`, error);
          alert(`Error processing ${bookData.title}: ${error}`);
        }
      }
      
      setFixProgress({ current: 10, total: 10, stage: 'Complete!' });
      
      console.log(`[Fix Search] Successfully processed ${processedBooks} books with ${totalIndices} search indices`);
      alert(`Successfully processed ${processedBooks} books! Created ${totalIndices} search entries from real PDF content. Search should now show accurate results.`);
      
    } catch (error) {
      console.error('Fix search error:', error);
      alert(`Failed to fix search: ${error}`);
    } finally {
      setIsFixingSearch(false);
      setTimeout(() => {
        setFixProgress({ current: 0, total: 0, stage: '' });
      }, 2000);
    }
  };

  const handleDeleteBook = async (book: any) => {
    // Show immediate feedback
    const bookTitle = book.title;
    
    try {
      const { materiaMedicaBookDb, materiaMedicaBookPageDb, materiaMedicaSearchIndexDb } = await import('@/lib/db/database');
      
      console.log(`[Delete] Deleting book: ${bookTitle}`);
      
      // Count items to delete
      const pages = materiaMedicaBookPageDb.getByBook(book.id);
      const allIndices = materiaMedicaSearchIndexDb.getAll();
      const bookIndices = allIndices.filter((index: any) => index.bookId === book.id);
      
      const totalItems = pages.length + bookIndices.length;
      console.log(`[Delete] Will delete ${pages.length} pages and ${bookIndices.length} indices`);
      
      // Show progress message for large deletions
      if (totalItems > 1000) {
        alert(`Deleting "${bookTitle}"...\n\nThis book has ${totalItems.toLocaleString()} items to delete.\nThis may take a few seconds. Please wait.`);
      }
      
      // Delete pages in batches to avoid UI freeze
      const pageBatchSize = 100;
      for (let i = 0; i < pages.length; i += pageBatchSize) {
        const batch = pages.slice(i, i + pageBatchSize);
        batch.forEach((page: any) => {
          materiaMedicaBookPageDb.delete(page.id);
        });
        // Yield to UI thread every 10 batches
        if (i % 1000 === 0) {
          await new Promise(resolve => setTimeout(resolve, 10));
        }
      }
      
      // Delete search indices in batches to avoid UI freeze
      const indexBatchSize = 1000;
      for (let i = 0; i < bookIndices.length; i += indexBatchSize) {
        const batch = bookIndices.slice(i, i + indexBatchSize);
        batch.forEach((index: any) => {
          materiaMedicaSearchIndexDb.delete(index.id);
        });
        // Yield to UI thread every batch
        await new Promise(resolve => setTimeout(resolve, 10));
        
        // Log progress for large deletions
        if (bookIndices.length > 10000 && i % 5000 === 0) {
          console.log(`[Delete] Progress: ${i}/${bookIndices.length} indices deleted`);
        }
      }
      
      // Delete the book itself
      materiaMedicaBookDb.delete(book.id);
      
      console.log(`[Delete] Successfully deleted ${bookTitle} with ${pages.length} pages and ${bookIndices.length} indices`);
      
      // Refresh the book list
      onRefresh();
      
      alert(`Successfully deleted "${book.title}"`);
      
    } catch (error) {
      console.error('[Delete] Error:', error);
      alert(`Failed to delete book: ${error}`);
    }
  };

  const handleTestSearch = async () => {
    try {
      const { materiaMedicaSearchIndexDb, materiaMedicaBookPageDb, materiaMedicaBookDb } = await import('@/lib/db/database');
      const { generateSnippet, calculateRelevanceScore, normalizeText } = await import('@/lib/pdf-utils-client');
      
      const allIndices = materiaMedicaSearchIndexDb.getAll();
      
      if (allIndices.length === 0) {
        setTestResults('No search indices found! Run Fix Search first.');
        return;
      }
      
      // Get sample words from the index
      const uniqueWords = [...new Set(allIndices.map((index: any) => index.word))];
      const sampleWords = uniqueWords.slice(0, 20);
      
      // Check book data
      const allBooks = materiaMedicaBookDb.getAll();
      
      // Test some of these actual words
      let results = `Found ${allIndices.length} total indices\n`;
      results += `Found ${allBooks.length} books in database\n\n`;
      
      if (allBooks.length > 0) {
        const firstBook = allBooks[0] as any;
        results += `First book details:\n`;
        results += `  ID: ${firstBook.id}\n`;
        results += `  Title: ${firstBook.title}\n`;
        results += `  Author: ${firstBook.author}\n`;
        results += `  FilePath: ${firstBook.filePath || 'NOT SET'}\n`;
        results += `  Total Pages: ${firstBook.totalPages}\n\n`;
      }
      
      results += `Sample indexed words:\n${sampleWords.join(', ')}\n\n`;
      
      // Test searching for some of the actual indexed words
      const wordsToTest = sampleWords.slice(0, 5);
      results += `Testing exact word searches:\n`;
      
      for (const word of wordsToTest) {
        const searchResults = materiaMedicaSearchIndexDb.searchWord(word);
        results += `"${word}": ${searchResults.length} results\n`;
      }
      
      // Test partial matching with common search terms
      results += `\nTesting partial matching:\n`;
      const partialTests = ['aconite', 'arsen', 'bell', 'calc', 'mental'];
      
      for (const term of partialTests) {
        const searchResults = materiaMedicaSearchIndexDb.searchWord(term);
        results += `"${term}": ${searchResults.length} results\n`;
      }
      
      // Test full search with "aconite"
      results += `\nTesting full search with "aconite":\n`;
      try {
        const query = 'aconite';
        const normalizedQuery = normalizeText(query);
        const keywords = normalizedQuery.split(' ').filter(k => k.length > 0);
        
        const matchingPages = new Map<string, any>();
        
        for (const keyword of keywords) {
          const indexRecords = materiaMedicaSearchIndexDb.searchWord(keyword);
          
          for (const record of indexRecords) {
            const typedRecord = record as any;
            const pageKey = `${typedRecord.bookId}:${typedRecord.pageNumber}`;
            
            if (matchingPages.has(pageKey)) {
              const existing = matchingPages.get(pageKey);
              existing.matchCount += 1;
              existing.keywords.push(keyword);
              existing.totalFrequency += typedRecord.frequency;
            } else {
              matchingPages.set(pageKey, {
                bookId: typedRecord.bookId,
                pageNumber: typedRecord.pageNumber,
                matchCount: 1,
                keywords: [keyword],
                totalFrequency: typedRecord.frequency
              });
            }
          }
        }
        
        results += `Found ${matchingPages.size} matching pages\n`;
        
        // Build results
        const searchResults: any[] = [];
        
        for (const pageMatch of matchingPages.values()) {
          const page: any = materiaMedicaBookPageDb.getByBookAndPage(
            pageMatch.bookId,
            pageMatch.pageNumber
          );
          
          if (!page) continue;
          
          const book: any = materiaMedicaBookDb.getById(pageMatch.bookId);
          if (!book) continue;
          
          const relevanceScore = calculateRelevanceScore(
            pageMatch.matchCount,
            page.wordCount,
            keywords.length
          );
          
          const snippet = generateSnippet(page.text, pageMatch.keywords, 200);
          
          searchResults.push({
            bookId: pageMatch.bookId,
            bookTitle: book.title,
            bookAuthor: book.author,
            pageNumber: pageMatch.pageNumber,
            snippet,
            relevanceScore,
            matchCount: pageMatch.matchCount
          });
        }
        
        searchResults.sort((a, b) => b.relevanceScore - a.relevanceScore);
        
        results += `Built ${searchResults.length} results\n`;
        
        if (searchResults.length > 0) {
          results += `\nFirst result:\n`;
          results += `  Book: ${searchResults[0].bookTitle}\n`;
          results += `  Page: ${searchResults[0].pageNumber}\n`;
          results += `  Relevance: ${Math.round(searchResults[0].relevanceScore)}%\n`;
          results += `  Snippet: ${searchResults[0].snippet.substring(0, 100)}...\n`;
        }
        
      } catch (searchError) {
        results += `Search Error: ${searchError}\n`;
      }
      
      setTestResults(results);
      
    } catch (error) {
      setTestResults(`Test failed: ${error}`);
    }
  };

  const handleClearAllBooks = async () => {
    const confirmed = confirm(
      '⚠️ WARNING: This will permanently delete ALL books, pages, and search indices from the database.\n\nThis action cannot be undone.\n\nAre you sure you want to continue?'
    );
    
    if (!confirmed) return;
    
    try {
      const { materiaMedicaBookDb, materiaMedicaBookPageDb, materiaMedicaSearchIndexDb } = await import('@/lib/db/database');
      
      console.log('[Clear All] Starting cleanup...');
      
      // Get counts
      const allBooks = materiaMedicaBookDb.getAll();
      const allPages = materiaMedicaBookPageDb.getAll();
      const allIndices = materiaMedicaSearchIndexDb.getAll();
      
      console.log(`[Clear All] Found ${allBooks.length} books, ${allPages.length} pages, ${allIndices.length} indices`);
      
      // Clear all books
      allBooks.forEach((book: any) => {
        materiaMedicaBookDb.delete(book.id);
      });
      
      // Clear all pages
      allPages.forEach((page: any) => {
        materiaMedicaBookPageDb.delete(page.id);
      });
      
      // Clear all indices
      allIndices.forEach((index: any) => {
        materiaMedicaSearchIndexDb.delete(index.id);
      });
      
      console.log('[Clear All] Cleanup complete');
      
      alert(`✅ Successfully cleared all data:\n\n📚 ${allBooks.length} books deleted\n📄 ${allPages.length} pages deleted\n🔍 ${allIndices.length} search indices deleted`);
      
      // Refresh the view
      onRefresh();
      
    } catch (error) {
      console.error('[Clear All] Error:', error);
      alert(`Failed to clear data: ${error}`);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading books...</div>
      </div>
    );
  }

  const displayBooks = searchQuery ? searchResults : books;

  if (books.length === 0) {
    return (
      <Card className="p-12 text-center">
        <div className="text-6xl mb-4">📚</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Books Yet</h3>
        <p className="text-gray-600 mb-6">
          Upload your first Materia Medica book to get started
        </p>
        <div className="flex gap-3 justify-center">
          <Button onClick={onRefresh}>Refresh</Button>
          <Button variant="secondary" onClick={handleTestSearch}>🧪 Test Search</Button>
        </div>
      </Card>
    );
  }

  return (
    <div>
      {/* Search Section */}
      <div className="mb-6 space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => {
                setSearchMode('books');
                setAiSearchData(null);
                setSearchResults([]);
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                searchMode === 'books'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              📚 Search Books
            </button>
            <button
              onClick={() => {
                setSearchMode('content');
                setAiSearchData(null);
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                searchMode === 'content'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🔍 Search Content
            </button>
            <button
              onClick={() => {
                setSearchMode('ai');
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                searchMode === 'ai'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🤖 AI Search
            </button>
          </div>
          
          <Button
            variant="secondary"
            onClick={handleTestSearch}
          >
            🧪 Test Search
          </Button>
          
          <Button
            variant="secondary"
            onClick={handleFixSearch}
            disabled={isFixingSearch}
          >
            {isFixingSearch ? '🔄 Fixing...' : '🔧 Fix Search'}
          </Button>
          
          <Button
            variant="secondary"
            onClick={handleClearAllBooks}
            className="bg-red-50 text-red-700 hover:bg-red-100"
          >
            🗑️ Clear All Books
          </Button>
        </div>

        {/* Progress Bar for Fix Search */}
        {isFixingSearch && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-blue-900">
                {fixProgress.stage}
              </span>
              <span className="text-sm text-blue-700">
                {fixProgress.current}/{fixProgress.total}
              </span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(fixProgress.current / Math.max(fixProgress.total, 1)) * 100}%` }}
              />
            </div>
            <div className="mt-2 text-xs text-blue-600">
              💡 You can navigate to other modules - this process will continue in the background
            </div>
          </div>
        )}

        {/* Test Results Display */}
        {testResults && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-900">🧪 Search Test Results</h3>
              <button
                onClick={() => setTestResults('')}
                className="text-gray-400 hover:text-gray-600 text-sm"
              >
                ✕ Close
              </button>
            </div>
            <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono bg-white p-3 rounded border max-h-64 overflow-y-auto">
              {testResults}
            </pre>
          </div>
        )}

        {/* Main Search Bar */}
        <div className="relative">
          <input
            type="text"
            placeholder={
              searchMode === 'books'
                ? "Search books by title, author, or tags..."
                : searchMode === 'ai'
                ? "Ask AI: e.g., 'remedy for fever with anxiety at night' or 'best medicine for headache with nausea'..."
                : "Search inside books for symptoms, remedies, or any text..."
            }
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {isSearching && (
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
              <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full"></div>
            </div>
          )}
        </div>

        {/* Search Results Info */}
        {searchQuery && (
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {searchMode === 'content' && searchResults.length > 0
                ? `Found ${searchResults.length} matches in books`
                : `Showing ${displayBooks.length} ${searchMode === 'books' ? 'books' : 'results'}`}
            </span>
            <button
              onClick={() => {
                setSearchQuery('');
                setSearchResults([]);
              }}
              className="text-blue-600 hover:text-blue-700"
            >
              Clear search
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {searchMode === 'ai' && searchQuery ? (
        <AISearchResults 
          results={searchResults} 
          aiData={aiSearchData}
          onOpenBook={onOpenBook} 
          searchQuery={searchQuery} 
        />
      ) : (searchMode === 'content' && searchQuery) ? (
        <ContentSearchResults results={searchResults} onOpenBook={onOpenBook} searchQuery={searchQuery} />
      ) : (
        <BooksGrid books={displayBooks} onOpenBook={onOpenBook} onDeleteBook={handleDeleteBook} />
      )}
    </div>
  );
}

// AI Search Results Component (NotebookLM-style)
function AISearchResults({ results, aiData, onOpenBook, searchQuery }: any) {
  console.log('[AISearchResults] Rendering with:', { 
    resultsCount: results?.length, 
    hasAiData: !!aiData,
    aiData 
  });
  
  const handleOpenResult = async (result: any) => {
    const { materiaMedicaBookDb } = await import('@/lib/db/database');
    const book = materiaMedicaBookDb.getById(result.bookId);
    
    if (book) {
      const keywords = searchQuery
        .toLowerCase()
        .split(/\s+/)
        .filter((word: string) => word.length > 2);
      
      onOpenBook({ 
        ...book, 
        initialPage: result.pageNumber,
        searchKeywords: keywords
      });
    }
  };
  
  if (!aiData && results.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="text-4xl mb-4">🤖</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">AI Search Not Configured</h3>
        <p className="text-gray-600 mb-4">
          To use AI-powered search, you need to configure your Groq API key
        </p>
        <div className="text-sm text-gray-700 space-y-2">
          <p>1. Go to Settings → AI Parsing</p>
          <p>2. Get a FREE API key from <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">console.groq.com/keys</a></p>
          <p>3. Enable AI Parsing and save your settings</p>
          <p className="mt-4 text-xs text-gray-500">The same API key will be used for both prescription parsing and AI search</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* AI-Generated Answer Section */}
      {aiData && (
        <Card className="p-6 bg-gradient-to-br from-blue-50 to-purple-50 border-2 border-blue-200">
          <div className="flex items-start gap-3 mb-4">
            <div className="text-2xl">🤖</div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {aiData.aiPowered ? '✨ AI-Powered Answer' : 'Search Interpretation'}
              </h3>
              
              {/* Interpretation */}
              {aiData.interpretation && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-1">Understanding your query:</p>
                  <p className="text-gray-800">{aiData.interpretation}</p>
                </div>
              )}
              
              {/* AI Answer */}
              {aiData.answer && (
                <div className="mb-4 p-4 bg-white rounded-lg border border-blue-200">
                  <p className="text-sm font-medium text-gray-700 mb-2">Answer:</p>
                  <p className="text-gray-900 leading-relaxed">{aiData.answer}</p>
                </div>
              )}
              
              {/* Suggested Medicines */}
              {aiData.suggestedMedicines && aiData.suggestedMedicines.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">💊 Suggested Medicines:</p>
                  <div className="flex flex-wrap gap-2">
                    {aiData.suggestedMedicines.map((medicine: string, idx: number) => (
                      <Badge key={idx} variant="default" className="bg-purple-100 text-purple-800 border-purple-300">
                        {medicine}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Recommendations */}
              {aiData.recommendations && (
                <div className="p-4 bg-white rounded-lg border border-blue-200">
                  <p className="text-sm font-medium text-gray-700 mb-2">📋 Recommendations:</p>
                  <p className="text-gray-800 text-sm">{aiData.recommendations}</p>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}
      
      {/* Source Citations */}
      {results.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            📚 Sources ({results.length} references found)
          </h3>
          <div className="space-y-3">
            {results.map((result: any, index: number) => (
              <Card 
                key={index} 
                className="p-4 hover:shadow-md transition-shadow cursor-pointer border-l-4 border-l-blue-500" 
                onClick={() => handleOpenResult(result)}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded flex items-center justify-center text-white text-sm flex-shrink-0">
                    📖
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-gray-900 text-sm">{result.bookTitle}</h4>
                      <Badge variant="default" className="text-xs">Page {result.pageNumber}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 mb-2">by {result.bookAuthor}</p>
                    <p className="text-sm text-gray-700 line-clamp-2" dangerouslySetInnerHTML={{ __html: result.snippet }} />
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span>Relevance: {Math.round(result.relevanceScore)}%</span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Content Search Results Component
function ContentSearchResults({ results, onOpenBook, searchQuery }: any) {
  const handleOpenResult = async (result: any) => {
    // Fetch the full book object from the database
    const { materiaMedicaBookDb } = await import('@/lib/db/database');
    const book = materiaMedicaBookDb.getById(result.bookId);
    
    if (book) {
      // Extract keywords from search query
      const keywords = searchQuery
        .toLowerCase()
        .split(/\s+/)
        .filter((word: string) => word.length > 2);
      
      // Pass the full book object with the page number and search keywords
      onOpenBook({ 
        ...book, 
        initialPage: result.pageNumber,
        searchKeywords: keywords
      });
    } else {
      alert('Book not found in database');
    }
  };
  
  if (results.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="text-4xl mb-4">🔍</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No matches found</h3>
        <p className="text-gray-600 mb-4">
          Try different keywords or check spelling
        </p>
        <div className="text-sm text-gray-500">
          <p>💡 <strong>Tip:</strong> Content search works with the extracted text from your PDFs.</p>
          <p>Try searching for "aconite", "anxiety", "fever", or "symptoms"</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {results.map((result: any, index: number) => (
        <Card key={index} className="p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => handleOpenResult(result)}>
          <div className="flex items-start gap-4">
            <div className="w-12 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded flex items-center justify-center text-white text-xl flex-shrink-0">
              📖
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-medium text-gray-900 truncate">{result.bookTitle}</h3>
                <span className="text-sm text-gray-500">by {result.bookAuthor}</span>
                <Badge variant="default">Page {result.pageNumber}</Badge>
              </div>
              <p className="text-sm text-gray-600 line-clamp-3" dangerouslySetInnerHTML={{ __html: result.snippet }} />
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                <span>Relevance: {Math.round(result.relevanceScore)}%</span>
                <span>{result.matchCount} matches</span>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

// Books Grid Component
function BooksGrid({ books, onOpenBook, onDeleteBook }: any) {
  if (books.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="text-4xl mb-4">📚</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No books found</h3>
        <p className="text-gray-600">Try adjusting your search or filters</p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {books.map((book: any) => (
        <BookCard key={book.id} book={book} onClick={() => onOpenBook(book)} onDelete={() => onDeleteBook(book)} />
      ))}
    </div>
  );
}

// Book Card Component
function BookCard({ book, onClick, onDelete }: any) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent opening the book when clicking delete
    if (confirm(`Are you sure you want to delete "${book.title}"? This will remove the book and all its search data.`)) {
      onDelete();
    }
  };
  
  return (
    <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer relative group" onClick={onClick}>
      {/* Delete button - shows on hover */}
      <button
        onClick={handleDelete}
        className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-10"
        title="Delete book"
      >
        🗑️
      </button>
      
      <div className="aspect-[3/4] bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg mb-3 flex items-center justify-center text-white text-4xl">
        📖
      </div>
      <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">{book.title}</h3>
      <p className="text-sm text-gray-600 mb-2">{book.author}</p>
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>{book.totalPages} pages</span>
        <span>{book.category}</span>
      </div>
      {book.tags && book.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {book.tags.slice(0, 2).map((tag: string, index: number) => (
            <Badge key={index} variant="default" className="text-xs">
              {tag}
            </Badge>
          ))}
          {book.tags.length > 2 && (
            <Badge variant="default" className="text-xs">
              +{book.tags.length - 2}
            </Badge>
          )}
        </div>
      )}
    </Card>
  );
}

// Upload View Component with Progress Tracking
function UploadView({ onUploadComplete }: any) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [textContent, setTextContent] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        alert('Please select a PDF file');
        return;
      }
      setSelectedFile(file);
      // Auto-fill title from filename
      const fileName = file.name.replace('.pdf', '').replace(/_/g, ' ');
      setTitle(fileName);
    }
  };

  const handleUpload = async () => {
    if (!title || !author || !textContent.trim()) {
      alert('Please fill in all required fields including text content');
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);
    setUploadStatus('Uploading...');

    try {
      // Create FormData
      const formData = new FormData();
      
      // If PDF is selected, include it (optional)
      if (selectedFile) {
        formData.append('file', selectedFile);
      } else {
        // Create a dummy PDF file if none selected
        const dummyPdf = new Blob([''], { type: 'application/pdf' });
        formData.append('file', dummyPdf, 'book.pdf');
      }
      
      formData.append('metadata', JSON.stringify({ title, author }));
      formData.append('textContent', textContent);

      setUploadProgress(30);
      setUploadStatus('Processing text...');

      // Upload file
      const response = await fetch('/api/materia-medica/upload', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'Upload failed');
      }

      setUploadProgress(70);
      setUploadStatus('Saving to database...');

      // Save book metadata to database
      const { materiaMedicaBookDb } = await import('@/lib/db/database');
      
      // Calculate total pages for display
      const charsPerPage = 2000;
      const totalPages = textContent ? Math.ceil(textContent.length / charsPerPage) : 0;
      
      materiaMedicaBookDb.create({
        id: data.bookId,
        title,
        author,
        filePath: data.filePath,
        fileSize: data.fileSize,
        totalPages: totalPages,
        uploadDate: new Date().toISOString(),
        processingStatus: 'completed',
        indexStatus: 'indexed',
        fullText: textContent // Store full text in book record
      });

      console.log(`[Upload Client] Saved book with ${totalPages} pages (text stored in book record)`);

      setUploadProgress(100);
      setUploadStatus('Complete!');

      // Show success message
      if (data.totalPages && data.searchIndices) {
        alert(`✅ Success!\n\nUploaded and processed "${title}"\n\n📄 ${data.totalPages} pages extracted\n🔍 ${data.searchIndices} searchable terms indexed\n\nYou can now search and read this book!`);
      } else {
        alert(`✅ File uploaded successfully!\n\n"${title}" has been added to your library.`);
      }

      // Reset form and go back to library
      setTimeout(() => {
        setSelectedFile(null);
        setTitle('');
        setAuthor('');
        setIsUploading(false);
        setUploadProgress(0);
        setUploadStatus('');
        onUploadComplete();
      }, 1000);

    } catch (error) {
      console.error('Upload error:', error);
      alert(`Upload failed: ${error}`);
      setIsUploading(false);
      setUploadProgress(0);
      setUploadStatus('');
    }
  };

  return (
    <Card className="p-8 max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <div className="text-6xl mb-4">📚</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Upload Materia Medica Book</h3>
        <p className="text-gray-600">
          Upload a PDF book to make it searchable and readable
        </p>
      </div>

      <div className="space-y-4">
        {/* File Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            PDF File (Optional)
          </label>
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileSelect}
            disabled={isUploading}
            className="block w-full text-sm text-gray-500
              file:mr-4 file:py-2 file:px-4
              file:rounded-md file:border-0
              file:text-sm file:font-semibold
              file:bg-blue-50 file:text-blue-700
              hover:file:bg-blue-100
              disabled:opacity-50"
          />
          {selectedFile && (
            <p className="mt-2 text-sm text-gray-600">
              Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
            </p>
          )}
          <p className="mt-1 text-xs text-gray-500">
            PDF file is optional - used for reference only. Text content below is required.
          </p>
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Book Title *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={isUploading}
            placeholder="e.g., Boericke Materia Medica"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          />
        </div>

        {/* Author */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Author *
          </label>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            disabled={isUploading}
            placeholder="e.g., William Boericke"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          />
        </div>

        {/* Text Content */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Book Text Content *
          </label>
          <textarea
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            disabled={isUploading}
            placeholder="Paste the complete text content of the book here..."
            rows={12}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 font-mono text-sm"
          />
          <p className="mt-1 text-xs text-gray-500">
            Paste the full text content extracted from your PDF. This will be used for searching and display.
          </p>
        </div>

        {/* Progress Bar */}
        {isUploading && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-blue-900">{uploadStatus}</span>
              <span className="text-sm text-blue-700">{uploadProgress}%</span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 pt-4">
          <Button
            onClick={handleUpload}
            disabled={!title || !author || !textContent.trim() || isUploading}
            className="flex-1"
          >
            {isUploading ? '⏳ Processing...' : '⬆️ Upload & Process'}
          </Button>
          <Button
            variant="secondary"
            onClick={onUploadComplete}
            disabled={isUploading}
          >
            Cancel
          </Button>
        </div>

        {/* Info */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg text-sm text-gray-600">
          <p className="font-medium mb-2">ℹ️ How to upload a book:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Select a PDF file (optional - for reference)</li>
            <li>Enter the book title and author</li>
            <li>Paste the complete text content of the book</li>
            <li>Click Upload & Process to save and index the book</li>
            <li>Book becomes immediately searchable and readable</li>
          </ul>
        </div>
      </div>
    </Card>
  );
}

// Book Reader View Component with Enhanced Text Display and Highlighting
function BookReaderView({ book, onClose, searchKeywords = [] }: any) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageContent, setPageContent] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(0);
  const [viewMode, setViewMode] = useState<'text' | 'pdf'>('text');
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [readingMode, setReadingMode] = useState(false);

  useEffect(() => {
    if (book) {
      // Set initial page if provided
      if (book.initialPage) {
        setCurrentPage(book.initialPage);
      }
      
      // Check if PDF file exists
      if (book.filePath) {
        const url = `/${book.filePath}`;
        fetch(url, { method: 'HEAD' })
          .then(response => {
            if (response.ok) {
              setPdfUrl(url);
            }
          })
          .catch(() => setPdfUrl(null));
      }
      
      // Load page content from database
      loadPageContent(book.initialPage || 1);
    }
  }, [book]);

  const loadPageContent = async (pageNum: number) => {
    setIsLoading(true);
    try {
      const { materiaMedicaBookDb } = await import('@/lib/db/database');
      const bookData = materiaMedicaBookDb.getById(book.id) as any;
      
      if (!bookData || !bookData.fullText) {
        console.log(`[BookReader] No full text found for book ${book.id}`);
        setPageContent(null);
        setTotalPages(0);
        setIsLoading(false);
        return;
      }
      
      // Split text into pages on-the-fly
      const charsPerPage = 2000;
      const fullText = bookData.fullText;
      const calculatedTotalPages = Math.ceil(fullText.length / charsPerPage);
      
      setTotalPages(calculatedTotalPages);
      
      console.log(`[BookReader] Book has ${calculatedTotalPages} pages (calculated from ${fullText.length} chars)`);
      
      if (pageNum < 1 || pageNum > calculatedTotalPages) {
        console.log(`[BookReader] Page ${pageNum} out of range`);
        setPageContent(null);
        setIsLoading(false);
        return;
      }
      
      // Extract page text
      const startIdx = (pageNum - 1) * charsPerPage;
      const endIdx = Math.min(pageNum * charsPerPage, fullText.length);
      const pageText = fullText.substring(startIdx, endIdx).trim();
      
      // Count words
      const wordCount = pageText.trim().split(/\s+/).filter((w: string) => w.length > 0).length;
      
      setPageContent({
        pageNumber: pageNum,
        text: pageText,
        wordCount: wordCount,
        hasImages: false
      });
      
      console.log(`[BookReader] Loaded page ${pageNum}: ${pageText.length} chars, ${wordCount} words`);
      
    } catch (error) {
      console.error('Failed to load page content:', error);
      setPageContent(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      loadPageContent(newPage);
    }
  };

  const highlightText = (text: string, keywords: string[]) => {
    // Only apply search keyword highlighting if any
    if (!keywords || keywords.length === 0) {
      return text;
    }

    let highlightedText = text;
    
    // Sort keywords by length (longest first) to avoid partial replacements
    const sortedKeywords = [...keywords].sort((a, b) => b.length - a.length);
    
    sortedKeywords.forEach((keyword, index) => {
      const regex = new RegExp(`(${keyword})`, 'gi');
      highlightedText = highlightedText.replace(
        regex,
        `<mark class="bg-yellow-200 px-1 rounded font-medium" data-keyword="${index}">$1</mark>`
      );
    });

    return highlightedText;
  };

  const getFontSizeClass = () => {
    switch (fontSize) {
      case 'small': return 'text-sm';
      case 'large': return 'text-lg';
      default: return 'text-base';
    }
  };

  if (!book) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>No book selected</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-white shadow-sm">
        <div className="flex items-center gap-4">
          <Button variant="secondary" onClick={onClose}>
            ← Back to Library
          </Button>
          <div className="flex-1">
            <h2 className="font-semibold text-gray-900">{book.title}</h2>
            <p className="text-sm text-gray-600">{book.author}</p>
            {searchKeywords && searchKeywords.length > 0 && (
              <p className="text-xs text-blue-600 mt-1">
                🔍 Highlighting: {searchKeywords.join(', ')}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2 items-center">
          {/* Font Size Controls */}
          {viewMode === 'text' && (
            <div className="flex gap-1 mr-2">
              <button
                onClick={() => setFontSize('small')}
                className={`px-2 py-1 text-xs rounded ${fontSize === 'small' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}
                title="Small font"
              >
                A
              </button>
              <button
                onClick={() => setFontSize('medium')}
                className={`px-2 py-1 text-sm rounded ${fontSize === 'medium' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}
                title="Medium font"
              >
                A
              </button>
              <button
                onClick={() => setFontSize('large')}
                className={`px-2 py-1 text-base rounded ${fontSize === 'large' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}
                title="Large font"
              >
                A
              </button>
            </div>
          )}
          
          {/* Reading Mode Toggle */}
          {viewMode === 'text' && (
            <Button
              variant={readingMode ? 'primary' : 'secondary'}
              onClick={() => setReadingMode(!readingMode)}
              className="mr-2"
            >
              {readingMode ? '📖 Reading' : '📄 Normal'}
            </Button>
          )}
          
          <Button
            variant={viewMode === 'text' ? 'primary' : 'secondary'}
            onClick={() => setViewMode('text')}
          >
            📄 Text
          </Button>
          {pdfUrl && (
            <Button
              variant={viewMode === 'pdf' ? 'primary' : 'secondary'}
              onClick={() => setViewMode('pdf')}
            >
              📕 PDF
            </Button>
          )}
        </div>
      </div>
      
      {/* Content */}
      <div className={`flex-1 overflow-auto ${readingMode ? 'bg-amber-50' : 'bg-gray-100'} p-8`}>
        <div className={readingMode ? 'max-w-3xl mx-auto' : 'max-w-4xl mx-auto'}>
          {viewMode === 'text' ? (
            <div className={`${readingMode ? 'bg-white' : 'bg-white'} shadow-2xl rounded-lg`}>
              {/* Page Navigation */}
              <div className="border-b px-6 py-4 flex items-center justify-between bg-gradient-to-r from-gray-50 to-gray-100">
                <Button
                  variant="secondary"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                >
                  ← Previous
                </Button>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-gray-700">
                    Page {currentPage} of {totalPages}
                  </span>
                  <input
                    type="number"
                    min="1"
                    max={totalPages}
                    value={currentPage}
                    onChange={(e) => {
                      const page = parseInt(e.target.value);
                      if (page >= 1 && page <= totalPages) {
                        handlePageChange(page);
                      }
                    }}
                    className="w-20 px-3 py-1 border border-gray-300 rounded-md text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <Button
                  variant="secondary"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                >
                  Next →
                </Button>
              </div>

              {/* Page Content */}
              <div className={`${readingMode ? 'p-12' : 'p-8'} min-h-[700px]`}>
                {isLoading ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading page...</p>
                  </div>
                ) : pageContent ? (
                  <div className="prose prose-lg max-w-none">
                    <div
                      className={`text-gray-800 ${getFontSizeClass()} ${
                        readingMode 
                          ? 'leading-loose font-serif' 
                          : 'leading-relaxed font-serif'
                      } whitespace-pre-wrap`}
                      style={{
                        textAlign: 'justify',
                        hyphens: 'auto',
                        wordSpacing: readingMode ? '0.1em' : 'normal',
                        letterSpacing: readingMode ? '0.01em' : 'normal'
                      }}
                      dangerouslySetInnerHTML={{
                        __html: highlightText(pageContent.text, searchKeywords || [])
                      }}
                    />
                    {pageContent.text.length === 0 && (
                      <div className="text-center py-12 text-gray-500">
                        <div className="text-4xl mb-4">📄</div>
                        <p className="font-medium">This page appears to be empty or contains only images.</p>
                        <p className="text-sm mt-2">Try switching to PDF View to see the original content.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <div className="text-4xl mb-4">⚠️</div>
                    <p className="font-medium">Page content not available</p>
                    <p className="text-sm mt-2">This book may need to be reprocessed.</p>
                  </div>
                )}
              </div>

              {/* Page Info Footer */}
              {pageContent && (
                <div className="border-t px-6 py-3 bg-gradient-to-r from-gray-50 to-gray-100 text-xs text-gray-600 flex justify-between items-center">
                  <span className="flex items-center gap-2">
                    <span className="font-medium">{pageContent.wordCount.toLocaleString()}</span> words
                  </span>
                  <span className="text-gray-400">•</span>
                  <span className="flex-1 text-center font-medium text-gray-700">
                    {book.title} - Page {currentPage}
                  </span>
                  <span className="text-gray-400">•</span>
                  {pageContent.hasImages && (
                    <span className="flex items-center gap-1">
                      📷 Contains images
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white shadow-lg rounded-lg p-8">
              {pdfUrl ? (
                <iframe
                  src={`${pdfUrl}#page=${currentPage}`}
                  className="w-full h-[800px] border-0"
                  title={book.title}
                />
              ) : (
                <div className="text-center text-gray-500 py-12">
                  <p className="mb-2">PDF file not found</p>
                  <p className="text-sm">Expected path: {book.filePath || 'No path set'}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}