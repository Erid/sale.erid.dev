# Public release plan

1. Review the staged release with a secret scanner and inspect the fixtures, images and Git author email. The earlier repo included a WhatsApp contact and hosted project references. The local environment files and their backups belong outside Git.
2. The source carries the MIT license. Confirm which branding and images to distribute. Verify setup from a fresh clone with local Supabase, a manually created seller account, and the browser tests.
3. Choose how to publish. A fresh public repository from the reviewed snapshot keeps the old commits private. To preserve history, make a backup, rewrite the sensitive strings across branches and tags in a separate clone, then scan its complete history before publishing. Coordinate any replacement of existing remote refs separately. Rotate any actual credential discovered in history before publication.
4. Before the first hosted launch, disable public signup in the target Supabase project and check anonymous access to customer records and list phone numbers. Use a seller contact number intended to be shared at checkout. Set the public site URL and matching project keys in the deployment environment.
