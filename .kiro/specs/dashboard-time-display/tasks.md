# Implementation Plan: Dashboard Time Display

## Overview

This plan implements a real-time clock and date display for the Dashboard header. The implementation follows a bottom-up approach: first creating the presentational components (TimeTicker, DateDisplay), then the container component (TimeDisplay) with interval management, and finally integrating into the existing Header component. Property-based tests validate formatting correctness across all possible date inputs.

## Tasks

- [ ] 1. Create core time and date display components
  - [x] 1.1 Create TimeTicker component with time formatting
    - Create `src/components/layout/TimeTicker.tsx`
    - Implement component that accepts `currentTime: Date` prop
    - Format time using `toLocaleTimeString` with 12-hour format and AM/PM
    - Apply styling: `text-sm font-medium text-gray-900`
    - _Requirements: 1.1, 1.3, 1.4_
  
  - [ ]* 1.2 Write property test for time format completeness
    - **Property 1: Time Format Completeness**
    - **Validates: Requirements 1.1, 1.4**
    - Create `src/components/layout/__tests__/TimeDisplay.properties.test.tsx`
    - Use fast-check to generate random Date objects
    - Verify output matches pattern: `\d{1,2}:\d{2}:\d{2} (AM|PM)`
    - Run minimum 100 iterations
  
  - [x] 1.3 Create DateDisplay component with date formatting
    - Create `src/components/layout/DateDisplay.tsx`
    - Implement component that accepts `currentTime: Date` prop
    - Format date using `toLocaleDateString` with weekday, month, day, year
    - Apply styling: `text-sm text-gray-500`
    - Add responsive class: `hidden sm:block`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 5.3_
  
  - [ ]* 1.4 Write property test for date format completeness
    - **Property 2: Date Format Completeness**
    - **Validates: Requirements 2.1, 2.2, 2.3**
    - Verify output contains abbreviated day name (Mon-Sun)
    - Verify output contains abbreviated month name (Jan-Dec)
    - Verify output contains numeric day (1-31)
    - Verify output contains 4-digit year
    - Run minimum 100 iterations

- [ ] 2. Implement TimeDisplay container with interval management
  - [x] 2.1 Create TimeDisplay container component
    - Create `src/components/layout/TimeDisplay.tsx`
    - Implement state management with `useState<Date>`
    - Create `useEffect` hook with `setInterval` for 1000ms updates
    - Implement cleanup function with `clearInterval`
    - Render TimeTicker and DateDisplay with currentTime prop
    - Apply container styling: `flex items-center gap-2 px-4 border-l border-gray-200`
    - _Requirements: 1.2, 1.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.4_
  
  - [ ]* 2.2 Write unit tests for TimeDisplay component
    - Create `src/components/layout/__tests__/TimeDisplay.test.tsx`
    - Test interval creation on mount with 1000ms delay
    - Test state updates trigger re-renders
    - Test cleanup function clears interval on unmount
    - Test no memory leaks after multiple mount/unmount cycles
    - Test component renders both TimeTicker and DateDisplay
    - Test responsive behavior (date hidden on mobile)
    - _Requirements: 1.2, 1.5, 4.2, 4.4, 5.1, 5.2, 5.3_

- [x] 3. Checkpoint - Verify component functionality
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Integrate TimeDisplay into Header component
  - [x] 4.1 Add TimeDisplay to Header component
    - Open `src/components/layout/Header.tsx`
    - Import TimeDisplay component
    - Insert TimeDisplay between page title section and spacer div
    - Verify vertical alignment with existing header elements
    - _Requirements: 3.3, 3.4, 3.5_
  
  - [ ]* 4.2 Write integration tests for Header with TimeDisplay
    - Create or update `src/components/layout/__tests__/Header.integration.test.tsx`
    - Test TimeDisplay appears in correct position in Header
    - Test TimeDisplay receives updates while Header is mounted
    - Test styling consistency with other header elements
    - Test proper spacing and border separator
    - _Requirements: 3.3, 3.4, 3.5_

- [x] 5. Final checkpoint - Verify complete integration
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check library to validate formatting across all possible dates
- Unit tests verify component behavior, lifecycle, and responsive design
- Integration tests ensure proper positioning and styling within the Header
- The implementation uses TypeScript with React hooks for state management
- All components follow existing project patterns for styling (Tailwind CSS classes)
