# Connect the booking widget to OwnerRez

About 20 minutes, once. You need your OwnerRez login and a free Cloudflare account.

The booking service is `worker/worker.js`. It runs on Cloudflare, keeps your OwnerRez key secret, and gives the website live prices, availability and checkout links.

## 1. Get an OwnerRez access token

1. Log in to OwnerRez.
2. Go to **Settings**, find **API / Developer** settings, and open **Personal Access Tokens**.
3. Create a token named `Red Arrow website` and copy it. OwnerRez shows it only once.
4. Note the **email address you log in to OwnerRez with**. The token and that email together are the key.

Keep the token private. Don't email it or put it in the website. It goes only into Cloudflare in step 3.

## 2. Create the service on Cloudflare

1. Sign up or log in at **dash.cloudflare.com**.
2. Go to **Workers & Pages** > **Create** > **Create Worker**.
3. Name it `red-arrow-booking` and click **Deploy**. You'll get an address like `https://red-arrow-booking.<your-name>.workers.dev`.
4. Click **Edit code**, delete the sample code, paste the whole of `worker/worker.js`, and click **Deploy**.

## 3. Add the settings

In the worker, go to **Settings** > **Variables and Secrets** and add:

| Name | Type | Value |
| --- | --- | --- |
| `OWNERREZ_USER` | Text | Your OwnerRez login email |
| `OWNERREZ_TOKEN` | **Secret** | The token from step 1 |
| `ALLOWED_ORIGINS` | Text | `https://redarrowcabins.com,https://www.redarrowcabins.com` |

Click **Deploy** after saving.

## 4. Check it works and find the cabin IDs

Open this in your browser (use your worker's address):

```
https://red-arrow-booking.<your-name>.workers.dev/api/properties?scope=all
```

You should see a list of your OwnerRez properties, each with an `id` number and `name`. If you see an error instead, the email or token in step 3 is wrong.

Copy the IDs of the five cabins (and the "All 5 Cabins" listing, if you've created it).

## 5. Group the cabins

Back in **Variables and Secrets**, add one more:

| Name | Type | Value |
| --- | --- | --- |
| `COLLECTIONS` | Text | `{"red-arrow": [ID1, ID2, ID3, ID4, ID5, ALL5_ID]}` |

Use the real numbers, for example `{"red-arrow": [123401, 123402, 123403, 123404, 123405, 123406]}`. Deploy again.

Optional: `THANK_YOU_URL` = `https://redarrowcabins.com/` sends guests back to the site after they pay.

## 6. Connect the website

Send these to whoever maintains the site (or Claude):
- the worker address from step 2
- which ID is which cabin

The site then gets three small changes (README, "Go live"): real IDs in `main.js`, the worker address on both pages, and the widget loaded from `<worker address>/widget.js`.

## 7. Test before announcing it

- Pick dates on the live site and check the price matches OwnerRez for the same stay.
- Click **Reserve**, fill in your own details, and check you land on OwnerRez checkout. Don't pay. The held quote will show in OwnerRez; delete it.
- Add an owner block in OwnerRez and check the site won't let anyone book those dates.

## Optional: AI agents

The agent page documents the service at `https://api.redarrowcabins.com`. To use that address, in Cloudflare open the worker > **Settings** > **Domains & Routes** > **Add custom domain** > `api.redarrowcabins.com`. This needs redarrowcabins.com's DNS to be on Cloudflare. Otherwise, the site's `API` setting in `tools/site_data.py` can point to the `workers.dev` address instead.
