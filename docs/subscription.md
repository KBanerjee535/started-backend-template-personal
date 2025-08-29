# ENV need to update 

RAZORPAY_KEY_ID=""
RAZORPAY_KEY_SECRET=""
RAZORPAY_WEBHOOK_SECRET=""
RAZORPAY_ACCOUNT_ID=""

BACKEND_URL="" // Must need to be HTTPS 
DEFAULT_CURRENCY="INR"
PAYMENT_COLLECTION_DATE=6

FOR HTTPS URL in localhost you can use cloudflare tunneling see the instructions https://chatgpt.com/share/67e4fb70-5620-8006-a11d-35440372a7fc

```
cloudflared tunnel run nestkit

```

Frontend end .env need to update VITE_RAZORPAY_KEY value will be same as RAZORPAY_KEY_ID