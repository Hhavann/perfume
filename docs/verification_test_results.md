### Scenario Testing Results

| Scenario | Expected | Result | Mismatches Flagged |
| --- | --- | --- | --- |
| Valid Matched Message | Verified | 🟢 Pass (Verified) | None |
| Modified Total | Warning (Mismatch) | 🟢 Pass (Warning (Mismatch)) | `Total` (DB: 28000, Msg: 3000)<br> |
| Modified Quantity | Warning (Mismatch) | 🟢 Pass (Warning (Mismatch)) | `Product 1 quantity` (DB: 1, Msg: 2)<br> |
| Modified Product Name | Warning (Mismatch) | 🟢 Pass (Warning (Mismatch)) | `Product 1 name` (DB: عود الملوك, Msg: عود الملوك Modified)<br>`Product 1 ID` (DB: 1, Msg: Missing)<br> |
| Modified Coupon | Warning (Mismatch) | 🟢 Pass (Warning (Mismatch)) | `Coupon Applied` (DB: ALFARAS20, Msg: ALFARAS10)<br> |
| Missing Product | Warning (Mismatch) | 🟢 Pass (Warning (Mismatch)) | `Product 1` (DB: عود الملوك (100ml), Msg: Missing)<br> |
| Added Fake Product | Warning (Mismatch) | 🟢 Pass (Warning (Mismatch)) | `Product 2` (DB: None (Fake Product), Msg: Fake Oud (50ml))<br> |
| Invalid Order ID | Invalid Order ID | 🟢 Pass (Invalid Order ID) | None |
| Invalid Verification Token | Warning (Mismatch) | 🟢 Pass (Warning (Mismatch)) | `Verification Token` (DB: Valid Hash Match, Msg: BADTOKEN1234)<br> |
