# ABC B2B storefront preview

Status: skeleton.

This repository will hold the Storybook preview of the storefront screens specified in [aispanda/B2B-Commerce](https://github.com/aispanda/B2B-Commerce). No components, stories or screens are built yet.

## Source of truth

The B2B Commerce repository owns the screen specifications, design tokens and page copy. This repository reads them from B2B Commerce at the commit pinned in [upstream.json](upstream.json) and never copies them.

All preview data is synthetic. This repository has no Salesforce connection and does not touch a live org. It is a fictional demo and learning resource.

## Disclaimer

ABC Med is fictional. The people and data are invented for demonstration and learning. This repository contains no approved client requirements. Treat a claim about behavior in a Salesforce environment as unverified unless a result file records the test and its evidence.

The material is provided as is, without warranty. You use it at your own risk and are responsible for reviewing, testing and securing anything you adopt. See the [security policy](SECURITY.md) for scan coverage and how to report a problem.

## Licence

The code and synthetic fixture data use the [MIT licence](LICENSE).
