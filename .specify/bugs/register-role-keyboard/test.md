# Bug Verification — Register role keyboard navigation

On the baseline image, ArrowRight stayed on Sinh viên and Tab moved to Giảng viên. On the patched image, ArrowRight selected and focused Giảng viên. Tab exited the group and Shift+Tab returned to the selected role. ArrowLeft, Up and Down selected the adjacent role. The focus ring rendered around the card. Name, email, MSSV and both password fields retained their values after a role round trip. Pointer selection continued to work.

The author ran Chrome at 390, 1024 and 1440 px and the independent reviewer reran keyboard changes on Chrome at 390 and 1440 px. Asset `index-BnsJAzGx.js` identifies the observed build. Raw Chrome evidence and the SHA-256 patch receipt are in the MVP QA evidence directory.

Gates for release still include the pending English copy, full acceptance scope and CI on the final SHA.
