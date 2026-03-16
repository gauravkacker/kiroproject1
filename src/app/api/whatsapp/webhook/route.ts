import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();
    if (!message?.text) return NextResponse.json({ success: false, error: 'No message text' });

    const { parseWhatsAppMessage } = await import('@/lib/whatsapp-parser');
    const { validateParsedAppointment } = await import('@/lib/whatsapp-validator');
    const { addParsingLog, generateLogId } = await import('@/lib/db/whatsapp-parser-storage');

    const parseResult = parseWhatsAppMessage(message.text);

    const log = {
      id: generateLogId(),
      timestamp: message.timestamp || new Date().toISOString(),
      message: message.text,
      result: parseResult,
      clinicId: 'default',
    };

    if (!parseResult.success) {
      addParsingLog(log);
      return NextResponse.json({ success: false, error: parseResult.error });
    }

    const validationResult = validateParsedAppointment(parseResult.data!);
    (log as any).validationResult = validationResult;

    if (!validationResult.valid) {
      addParsingLog(log);
      return NextResponse.json({ success: false, error: validationResult.errors.join(', ') });
    }

    addParsingLog(log);
    return NextResponse.json({ success: true, data: parseResult.data });
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error }, { status: 500 });
  }
}
