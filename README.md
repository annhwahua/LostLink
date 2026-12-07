# LostLink – Lost and Found Management System

## Overview
LostLink is a responsive front-end prototype for a school lost and found service. Users can report lost/found items, browse reports, submit claim requests, and manage records.

## Technologies
- HTML5
- CSS3
- Vanilla JavaScript
- Browser LocalStorage
- JSON export

## Setup
1. Extract the ZIP file.
2. Open `index.html` in a modern browser, or use the VS Code Live Server extension.
3. No backend, database, build process, or package installation is required.

## Demo features
- Dashboard statistics and recent reports
- Lost and found item submission with validation
- Search and filter
- Item detail view
- Claim request submission and simulated approval/rejection
- Edit, delete, and status update
- LocalStorage persistence
- JSON export
- Responsive layout

## Important limitations
- This is a front-end demonstration only.
- LocalStorage is limited to the current browser and device.
- There is no real authentication or role-based access control. Admin tools are visible in the prototype.
- Claim approvals are simulated and do not verify real ownership.
- No real email, SMS, or push notifications are sent.
- Do not use real sensitive personal information in the demonstration.

## Suggested testing
Test the full report and claim workflows in Chrome and Edge. Check desktop, tablet, and mobile widths. Refresh after creating a report to confirm it remains saved. Test empty fields, invalid email, future dates, search with no results, status changes, edits, and deletion confirmation.
