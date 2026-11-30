# Files copied from the owner's earlier ERP (his own repository), for PORTING

Source: the owner's earlier ERP (Next.js + Prisma), built for a client group.
Layout here mirrors its src/ folder. These files are INPUT for task 38: they
are ported into MubinFlow's packages and then this folder is DELETED. Never
ship this folder. Do not name the source system or its client on any screen,
in any message or in code comments of the ported files: scrub them.
Rules for the port: money is bigint fils (not Prisma.Decimal); errors use
EngineError; British spelling; messages through the catalogues (en and ar);
no compliance or acceptance claims; no vendor names (devices, banks); no
hard-coded rule constants (Sunday rest day, holiday dates, multipliers): they
belong in rule packs with source and status.
