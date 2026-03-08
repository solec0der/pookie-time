import { ParsedShift } from '@/types'

/**
 * Parse the simple "Einsatzplan" format PDFs
 * Example content:
 * "22.5 h
 * Björn Kunz
 * 8.5 h
 * 23.12.2025
 * 12:30-21:00 G / Kioskkasse 3 (Frühdienst)"
 */
export function parseSimpleEinsatzplan(text: string, source: string): ParsedShift[] {
  const shifts: ParsedShift[] = []
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
  
  // Pattern to match dates like "23.12.2025" or "02.11.2025"
  const datePattern = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/
  
  // Pattern to match time ranges like "12:30-21:00" or "17:00-21:00"
  const timePattern = /^(\d{1,2}:\d{2})-(\d{1,2}:\d{2})\s+(.+)$/
  
  let currentDate: Date | null = null
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    
    // Skip hour summary lines like "8.5 h" or "22.5 h"
    if (/^\d+(\.\d+)?\s*h$/i.test(line)) {
      continue
    }
    
    // Check if this line is a date
    const dateMatch = line.match(datePattern)
    if (dateMatch) {
      const [, day, month, year] = dateMatch
      // Use UTC to avoid timezone issues
      currentDate = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day), 12, 0, 0))
      continue
    }
    
    // Check if this line is a time + shift info
    const timeMatch = line.match(timePattern)
    if (timeMatch && currentDate) {
      const [, startTime, endTime, restOfLine] = timeMatch
      
      // Parse the rest: "G / Kioskkasse 3 (Frühdienst)" or "Ticketkontrolle (Spätdienst)"
      const shiftTypeMatch = restOfLine.match(/\((Frühdienst|Spätdienst)\)/i)
      const shiftType = shiftTypeMatch 
        ? (shiftTypeMatch[1].toLowerCase().includes('früh') ? 'früh' : 'spät')
        : (parseInt(startTime.split(':')[0]) < 15 ? 'früh' : 'spät')
      
      // Extract location and role
      let location = restOfLine.replace(/\((Frühdienst|Spätdienst)\)/i, '').trim()
      let role = ''
      
      // Check for role pattern like "G / Kioskkasse 3" or "C / Ticketkasse 2"
      const roleMatch = location.match(/^([A-Z])\s*\/\s*(.+)$/)
      if (roleMatch) {
        role = roleMatch[1]
        location = roleMatch[2].trim()
      }
      
      shifts.push({
        date: currentDate,
        startTime,
        endTime,
        location,
        role,
        shiftType: shiftType as 'früh' | 'spät',
        source,
      })
      
      // Reset current date after processing (each date has one shift in these PDFs)
      currentDate = null
    }
  }
  
  return shifts
}

/**
 * Parse the table format "Operateur" PDFs
 * Columns: Urs|Aaron|Agnes|Sandra|Matheus|Patrick|Björn|Natalie (8 columns, Björn is index 6)
 * Values: "x" = not working, "xxx" = vacation, "früh -18.00" = 12:00-18:00, "spät 18.00+" = 18:00-23:00
 */
export function parseOperateurTable(text: string, source: string): ParsedShift[] {
  const shifts: ParsedShift[] = []
  
  const monthMap: Record<string, number> = {
    'jan': 0, 'feb': 1, 'mär': 2, 'mar': 2, 'apr': 3, 'mai': 4, 'jun': 5,
    'jul': 6, 'aug': 7, 'sep': 8, 'okt': 9, 'nov': 10, 'dez': 11
  }
  
  const yearMatch = text.match(/\d{2}\.\d{2}\.(\d{4})/)
  const baseYear = yearMatch ? parseInt(yearMatch[1]) : new Date().getFullYear()
  
  const dateRegex = /(\d{1,2})\.\s*(Jan|Feb|Mär|Mar|Apr|Mai|Jun|Jul|Aug|Sep|Okt|Nov|Dez)(Mo|Di|Mi|Do|Fr|Sa|So)/gi
  
  interface DateMatch {
    index: number
    length: number
    day: number
    month: string
  }
  
  const matches: DateMatch[] = []
  let m
  while ((m = dateRegex.exec(text)) !== null) {
    matches.push({
      index: m.index,
      length: m[0].length,
      day: parseInt(m[1]),
      month: m[2].toLowerCase()
    })
  }
  
  // Shift patterns with their times
  const shiftPatterns = [
    { regex: /früh,?\s*Event/i, type: 'früh' as const, start: '12:00', end: '18:00' },
    { regex: /früh\s*-\s*18\.00/i, type: 'früh' as const, start: '12:00', end: '18:00' },
    { regex: /früh\s*-\s*spät/i, type: 'früh' as const, start: '12:00', end: '23:00' },
    { regex: /Zauber-?früh/i, type: 'früh' as const, start: '09:00', end: '14:00' },
    { regex: /spät\s*18\.00\+/i, type: 'spät' as const, start: '18:00', end: '23:00' },
    { regex: /spät\s*13\.00\+/i, type: 'spät' as const, start: '13:00', end: '23:00' },
  ]
  
  // Combined pattern to match any shift or x-sequence
  const tokenRegex = /(früh,?\s*Event|früh\s*-\s*18\.00|früh\s*-\s*spät|Zauber-?früh|spät\s*18\.00\+|spät\s*13\.00\+|x+)/gi
  
  for (let i = 0; i < matches.length; i++) {
    const curr = matches[i]
    const nextIndex = i < matches.length - 1 ? matches[i + 1].index : text.length
    const rowContent = text.substring(curr.index + curr.length, nextIndex)
    
    const month = monthMap[curr.month]
    if (month === undefined) continue
    
    let year = baseYear
    if (month < 8) year = baseYear + 1
    
    const date = new Date(Date.UTC(year, month, curr.day, 12, 0, 0))
    
    // Tokenize the row
    interface Token {
      text: string
      isShift: boolean
      shiftInfo?: { type: 'früh' | 'spät', start: string, end: string }
    }
    
    const tokens: Token[] = []
    let tokenMatch
    const re = new RegExp(tokenRegex.source, 'gi')
    
    while ((tokenMatch = re.exec(rowContent)) !== null) {
      const tokenText = tokenMatch[0]
      let shiftInfo: { type: 'früh' | 'spät', start: string, end: string } | undefined
      for (const pattern of shiftPatterns) {
        if (pattern.regex.test(tokenText)) {
          shiftInfo = { type: pattern.type, start: pattern.start, end: pattern.end }
          break
        }
      }
      tokens.push({ text: tokenText, isShift: !!shiftInfo, shiftInfo })
    }
    
    // Find shift positions
    const shiftIndices = tokens.map((t, idx) => t.isShift ? idx : -1).filter(idx => idx >= 0)
    
    if (shiftIndices.length >= 2) {
      const lastToken = tokens[tokens.length - 1]
      
      // Check if last token is a shift (Natalie working)
      if (lastToken.isShift) {
        // Natalie is working - Björn would be 2nd-to-last shift, but we need to check
        // if there's an x-sequence before Natalie's shift that includes Björn
        const natalieShiftIdx = shiftIndices[shiftIndices.length - 1]
        const prevToken = tokens[natalieShiftIdx - 1]
        
        // If the token before Natalie's shift is an x-sequence, Björn is not working
        if (prevToken && !prevToken.isShift) {
          continue
        }
        
        // Otherwise, 2nd-to-last shift is Björn's
        if (shiftIndices.length >= 2) {
          const bjornShiftIdx = shiftIndices[shiftIndices.length - 2]
          const bjornShift = tokens[bjornShiftIdx]
          if (bjornShift.shiftInfo) {
            shifts.push({
              date,
              startTime: bjornShift.shiftInfo.start,
              endTime: bjornShift.shiftInfo.end,
              location: 'Operateur',
              role: '',
              shiftType: bjornShift.shiftInfo.type,
              source,
            })
          }
        }
      } else {
        // Last token is an x-sequence - determine if last shift is Björn's
        const lastShiftIdx = shiftIndices[shiftIndices.length - 1]
        const secondLastShiftIdx = shiftIndices[shiftIndices.length - 2]
        const firstShiftIdx = shiftIndices[0]
        
        // Count x's between the two last shifts
        let xsBetween = 0
        for (let j = secondLastShiftIdx + 1; j < lastShiftIdx; j++) {
          xsBetween += (tokens[j].text.match(/x/gi) || []).length
        }
        
        // Rules for determining if Björn is working:
        // 1. If xsBetween === 1 AND last token is x-sequence, Björn+others merged (not working)
        // 2. If last token length >= 3 (e.g., 'xxx'), Björn's x is included (not working)
        // 3. If first shift is at index 0 (Urs working) AND xsBetween <= 6 AND xsAfter >= 2, last shift is Patrick's
        // 4. If xsAfter === 2 AND xsBetween <= 4 AND xsBeforeFirstShift < 7, not enough columns for Björn
        // 5. If there are 4+ x's AFTER the last shift, those include Björn (not working)
        // Otherwise, the last shift belongs to Björn
        
        const xsAfterLastShift = tokens.slice(lastShiftIdx + 1)
          .reduce((sum, t) => sum + (t.text.match(/x/gi) || []).length, 0)
        
        const xsBeforeFirstShift = tokens.slice(0, firstShiftIdx)
          .reduce((sum, t) => sum + (t.text.match(/x/gi) || []).length, 0)
        
        const shouldSkip = 
          (xsBetween === 1 && !lastToken.isShift) ||
          lastToken.text.length >= 3 ||
          (firstShiftIdx === 0 && xsBetween <= 6 && xsAfterLastShift >= 2) ||
          (xsAfterLastShift === 2 && xsBetween > 0 && xsBetween <= 4 && xsBeforeFirstShift >= 3 && xsBeforeFirstShift < 7) ||
          xsAfterLastShift >= 4
        
        if (shouldSkip) {
          continue
        }
        
        // Last shift is Björn's
        const bjornShift = tokens[lastShiftIdx]
        if (bjornShift.shiftInfo) {
          shifts.push({
            date,
            startTime: bjornShift.shiftInfo.start,
            endTime: bjornShift.shiftInfo.end,
            location: 'Operateur',
            role: '',
            shiftType: bjornShift.shiftInfo.type,
            source,
          })
        }
      }
    } else if (shiftIndices.length === 1) {
      // Only 1 shift in the row - check if it could be Björn's
      // Björn's shift should be 2nd-to-last AND the last token should be 1-2 x's only
      const shiftIdx = shiftIndices[0]
      const lastToken = tokens[tokens.length - 1]
      
      // If last token has 3+ x's, Björn's x is included in it (not working)
      // If last token is a shift or has 1-2 x's, and shift is 2nd-to-last, it's Björn's
      if (shiftIdx === tokens.length - 2 && (!lastToken.text.match(/^x+$/) || lastToken.text.length <= 2)) {
        const bjornShift = tokens[shiftIdx]
        if (bjornShift.shiftInfo) {
          shifts.push({
            date,
            startTime: bjornShift.shiftInfo.start,
            endTime: bjornShift.shiftInfo.end,
            location: 'Operateur',
            role: '',
            shiftType: bjornShift.shiftInfo.type,
            source,
          })
        }
      }
    }
  }
  
  return shifts
}

/**
 * Main parser function that tries different parsing strategies
 */
export function parsePDF(text: string, filename: string): ParsedShift[] {
  // First try the simple Einsatzplan format
  let shifts = parseSimpleEinsatzplan(text, filename)
  
  // If we didn't find any shifts, try the Operateur table format
  if (shifts.length === 0) {
    shifts = parseOperateurTable(text, filename)
  }
  
  // Get today's date at midnight UTC for comparison
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  
  // Filter out any invalid shifts and past dates
  shifts = shifts.filter(shift => {
    if (!(shift.date instanceof Date) || isNaN(shift.date.getTime())) {
      return false
    }
    if (!shift.startTime || !shift.endTime) {
      return false
    }
    // Only include shifts from today onwards
    return shift.date >= today
  })
  
  // Sort by date
  shifts.sort((a, b) => a.date.getTime() - b.date.getTime())
  
  return shifts
}

/**
 * Utility to deduplicate shifts based on date and time
 */
export function deduplicateShifts(newShifts: ParsedShift[], existingShifts: ParsedShift[]): ParsedShift[] {
  const existingKeys = new Set(
    existingShifts.map(s => `${s.date.toISOString()}-${s.startTime}-${s.endTime}`)
  )
  
  return newShifts.filter(shift => {
    const key = `${shift.date.toISOString()}-${shift.startTime}-${shift.endTime}`
    return !existingKeys.has(key)
  })
}

