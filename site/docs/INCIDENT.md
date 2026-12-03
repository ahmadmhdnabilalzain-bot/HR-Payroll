# Incidents and data breaches: this website

One page of engineering guidance for the public website and its form.
It is not legal advice.

## What counts

- A message from the form, or the receiving address, seen by someone
  who should not see it.
- A secret or binding (see `SECRETS.md`) exposed, in the repository or
  elsewhere.
- The form sending mail it should not (spam through it, mail to another
  address), or the site serving content we did not publish.
- The form or the site down, when it lasts.

## Who decides

The owner of the establishment decides, including whether and whom to
notify. The lead prepares the facts and carries out the steps.

## First hour

1. Stop the leak. Remove the `CONTACT_SENDER` binding from the Pages
   project (the form then answers "not sent" and nothing is mailed), or
   roll Pages back to the last good deployment (`README.md`, "Deploy and
   roll back").
2. Rotate what may be exposed: `CONTACT_TO`, and any Cloudflare token
   used for deploys.
3. Keep the evidence: the log lines for the request ids involved, the
   deployment ids, the time you noticed. Do not delete anything yet.
4. Tell the owner what is known and what is not.

## What is recorded

For each incident, in the ledger: when it began and when it was
noticed, what data and how many people are involved, the cause as far
as known, what was done and when, who was told and when, and what will
stop it happening again.

## Notification

Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data
requires a controller to notify the UAE Data Office of a breach that
would prejudice the privacy, confidentiality or security of personal
data, and to tell the people affected. The owner decides with advice;
the time limits are set by the law and its regulations and are not
restated here because we have not verified them. The privacy notice on
the site already says we will tell the person and the Data Office.

## Recurring task: deletion after 12 months

The privacy notice says a form message stays in the company mailbox for
12 months after the last message with that person, then is deleted.

- On the first working day of each month the lead (or whoever the owner
  names) deletes from the mailbox every form message whose last exchange
  is more than 12 months old, and notes the date in the ledger.
- First due: 4 January 2027.
