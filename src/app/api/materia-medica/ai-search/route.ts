import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { query, books, apiKey } = await request.json();

    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { success: false, message: 'Query is required' },
        { status: 400 }
      );
    }

    if (!books || books.length === 0) {
      return NextResponse.json({
        success: true,
        results: [],
        interpretation: 'No books available to search.',
        message: 'Please upload books first.'
      });
    }

    console.log(`[AI Search] Processing query: "${query}" across ${books.length} books`);

    // Use Groq API for semantic search (same as prescription parsing)
    const groqApiKey = apiKey || process.env.GROQ_API_KEY;
    
    if (!groqApiKey) {
      console.warn('[AI Search] Groq API key not configured, falling back to keyword search');
      return fallbackKeywordSearch(query, books);
    }

    try {
      // Step 1: Quick keyword extraction from query
      const queryWords = query.toLowerCase().split(/\s+/).filter((w: string) => w.length > 2);
      
      // Step 2: Find relevant pages using keyword search
      const relevantPages: any[] = [];
      const charsPerPage = 2000;
      
      for (const book of books) {
        const bookData = book as any;
        if (!bookData.fullText) continue;
        
        const fullText = bookData.fullText;
        const totalPages = Math.ceil(fullText.length / charsPerPage);
        
        // Search through pages for keyword matches
        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
          const startIdx = (pageNum - 1) * charsPerPage;
          const endIdx = Math.min(pageNum * charsPerPage, fullText.length);
          const pageText = fullText.substring(startIdx, endIdx);
          const lowerPageText = pageText.toLowerCase();
          
          // Check if any query word is in this page
          const hasMatch = queryWords.some((word: string) => lowerPageText.includes(word));
          
          if (hasMatch) {
            relevantPages.push({
              bookId: bookData.id,
              bookTitle: bookData.title,
              bookAuthor: bookData.author,
              pageNumber: pageNum,
              text: pageText
            });
          }
        }
      }
      
      console.log(`[AI Search] Found ${relevantPages.length} relevant pages from keyword search`);
      
      // If no relevant pages found, fall back to keyword search
      if (relevantPages.length === 0) {
        console.log('[AI Search] No relevant pages found, using fallback');
        return fallbackKeywordSearch(query, books);
      }
      
      // Step 3: Prepare context from top relevant pages (limit to avoid token overflow)
      const maxPages = 10; // Limit to top 10 pages to stay within token limits
      const contextPages = relevantPages.slice(0, maxPages);
      
      const bookContext = contextPages.map((page: any) => {
        return `[${page.bookTitle} - Page ${page.pageNumber}]\n${page.text.substring(0, 1500)}...`;
      }).join('\n\n---\n\n');

      // Call Groq API with relevant page context
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${groqApiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: `You are a homeopathy expert assistant helping doctors find remedies in materia medica books.

You will be provided with relevant excerpts from materia medica books that match the user's query.

Analyze the provided book excerpts and the user's query to provide:
1. A clear interpretation of what they're looking for
2. A comprehensive answer based on the book excerpts provided
3. Relevant search keywords to find more information
4. Suggested homeopathic medicines mentioned in the excerpts
5. Specific recommendations based on the book content

IMPORTANT: Base your answer on the actual content provided in the book excerpts. Don't make up information.

Respond in JSON format:
{
  "interpretation": "Clear explanation of the query",
  "answer": "Comprehensive answer based on the book excerpts provided (2-3 sentences)",
  "keywords": ["keyword1", "keyword2", ...],
  "medicines": ["medicine1", "medicine2", ...],
  "recommendations": "Specific recommendations for the doctor based on the book content"
}`
            },
            {
              role: 'user',
              content: `Query: ${query}\n\nRelevant excerpts from materia medica books:\n\n${bookContext}`
            }
          ],
          temperature: 0.3,
          max_tokens: 1500
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq API error: ${response.statusText} - ${errorText}`);
      }

      const aiData = await response.json();
      const aiResponse = aiData.choices[0].message.content;
      
      console.log('[AI Search] Groq response:', aiResponse);
      
      // Parse AI response
      let parsedResponse;
      try {
        // Try to extract JSON from the response
        const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResponse = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('No JSON found in response');
        }
      } catch (e) {
        console.error('[AI Search] Failed to parse AI response:', aiResponse);
        return fallbackKeywordSearch(query, books);
      }

      console.log('[AI Search] Parsed response:', parsedResponse);

      // Search using AI-extracted keywords
      const searchKeywords = [
        ...(parsedResponse.keywords || []),
        ...(parsedResponse.medicines || [])
      ];

      const results = searchInBooks(books, searchKeywords);

      return NextResponse.json({
        success: true,
        results: results.slice(0, 20),
        interpretation: parsedResponse.interpretation || `Searching for: ${query}`,
        answer: parsedResponse.answer,
        suggestedMedicines: parsedResponse.medicines || [],
        recommendations: parsedResponse.recommendations,
        aiPowered: true
      });

    } catch (aiError) {
      console.error('[AI Search] AI processing error:', aiError);
      return fallbackKeywordSearch(query, books);
    }

  } catch (error) {
    console.error('[AI Search] Error:', error);
    return NextResponse.json(
      { success: false, message: 'AI search failed', error: String(error) },
      { status: 500 }
    );
  }
}

// Fallback to keyword search if AI is not available
function fallbackKeywordSearch(query: string, books: any[]) {
  console.log('[AI Search] Using fallback keyword search');
  
  const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 2);
  const results = searchInBooks(books, keywords);

  return NextResponse.json({
    success: true,
    results: results.slice(0, 20),
    interpretation: `Searching for: ${query}`,
    fallback: true,
    message: 'AI search not available. Using keyword search instead.'
  });
}

// Search function
function searchInBooks(books: any[], keywords: string[]) {
  const results: any[] = [];
  const charsPerPage = 2000;

  for (const book of books) {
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
      const matchedKeywords: string[] = [];
      
      for (const keyword of keywords) {
        if (lowerPageText.includes(keyword.toLowerCase())) {
          matchCount++;
          matchedKeywords.push(keyword);
        }
      }
      
      if (matchCount > 0) {
        // Generate snippet
        let snippet = '';
        const firstKeyword = matchedKeywords[0];
        const keywordIndex = lowerPageText.indexOf(firstKeyword.toLowerCase());
        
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
  
  // Sort by relevance
  results.sort((a, b) => b.relevanceScore - a.relevanceScore);
  
  return results;
}
