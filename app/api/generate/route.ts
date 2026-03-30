import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(req: NextRequest) {
  try {
    const { industry, orgDescription, recordTypes, complianceReqs } = await req.json();

    if (!orgDescription) {
      return NextResponse.json({ error: 'Organization description is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY is not configured' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
    });

    const prompt = `You are an expert in data governance, records management, and regulatory compliance. Generate a comprehensive data retention policy for the following organization.

ORGANIZATION: ${orgDescription}
INDUSTRY: ${industry}
SPECIFIC RECORD TYPES: ${recordTypes || 'General business records'}
COMPLIANCE REQUIREMENTS: ${complianceReqs || 'General data protection laws'}

Generate a complete data retention policy that includes:

## 1. POLICY PURPOSE AND SCOPE
- Purpose of the data retention policy
- Who it applies to (employees, contractors, third parties)
- How it integrates with GDPR, CCPA, HIPAA, SEC Rule 17a-4, FINRA, or other specified regulations
- Policy owner (DPO, Legal, Compliance)

## 2. DATA CLASSIFICATION
Define retention requirements by data classification:
- Public data
- Internal / Business data
- Confidential / Sensitive data
- Restricted / Highly Sensitive data (PII, PHI, financial data)

## 3. RETENTION SCHEDULE TABLE
For each category of records, provide:
| Record Category | Examples | Retention Period | Legal / Regulatory Basis | Storage Medium | Secure Destruction Method |

Specific retention guidance for ${industry}:
- Financial records (invoices, receipts, tax records)
- HR / employment records
- Customer records (accounts, communications, transactions)
- Contracts and legal documents
- Emails and instant messages
- System logs and security records
- Marketing / analytics data
- Employee monitoring data (if applicable)
- Health records (if applicable)
- Any specific records from: ${recordTypes}

## 4. LEGAL HOLD PROCEDURES
- What triggers a legal hold
- Who can issue a legal hold
- Legal hold notification template
- What data must be preserved
- How to suspend normal deletion during legal hold
- Duration of legal hold
- Release of legal hold procedure
- Spoliation consequences for failure to preserve

## 5. SECURE DESTRUCTION PROTOCOL
For each destruction method:
- Electronic data (certified deletion, overwrite methods)
- Physical documents (shredding standards — cross-cut vs. strip-cut)
- Hardware (HDD/SSD destruction)
- Cloud data (deletion verification, chain of custody)
- Third-party destruction (certificates of destruction required)
- Destruction log requirements

## 6. THIRD-PARTY AND VENDOR DATA
- Retention requirements imposed on data processors
- How to verify vendor compliance with retention requirements
- What happens to data when vendor relationship ends

## 7. IMMEDIATE DELETION TRIGGERS
- When data must be deleted immediately (withdrawal of consent, erasure request)
- GDPR "right to be forgotten" procedure integration
- Data minimization principle

## 8. ARCHIVING AND BACKUP CONSIDERATIONS
- Backup retention (usually 90 days for most organizations)
- Long-term archival for regulatory compliance
- How archived data differs from active data
- Access controls for archived data

## 9. POLICY IMPLEMENTATION CHECKLIST
- Data inventory and mapping (Article 30 GDPR Records of Processing)
- Assigning retention periods to each data category
- Communicating policy to all employees
- Training requirements
- Exception approval process
- Annual policy review procedure

## 10. ENFORCEMENT AND EXCEPTIONS
- How exceptions are approved
- Who can grant exceptions
- Monitoring and audit procedures
- Consequences of policy violations

## 11. RETENTION SCHEDULE SUMMARY
A clean, one-page retention schedule summary that can be used as a quick reference.

Format everything with clear tables and checklists. The retention schedule should include specific time periods (not vague "as required by law").`;

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: 'You are a senior data governance and records management expert. Generate thorough, specific retention schedules with concrete time periods and destruction methods. Reference specific regulations (SEC Rule 17a-4, FINRA Rule 4511, GDPR Article 5(1)(e), HIPAA, CCPA) accurately. Always include legal hold procedures and secure destruction protocols.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.6,
      max_tokens: 4000,
    });

    const output = completion.choices[0]?.message?.content || 'No output generated.';

    return NextResponse.json({ output });
  } catch (err: unknown) {
    console.error('Retention policy generation error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
