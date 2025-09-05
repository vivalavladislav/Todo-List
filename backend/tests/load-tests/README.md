# Load Testing

This directory contains Artillery-based load tests for the Notes API.

## Tests Available

1. `get-notes-test.yml` - Tests the GET /api/notes endpoint

## Test Phases

- Warm up (30s): Gradually increases from 1 to 5 users/second
- Sustained load (60s): Maintains 5 users/second
- Peak load (30s): Increases from 5 to 10 users/second
- Cool down (30s): Reduces to 1 user/second

## Running the Tests

Make sure your backend server is running first, then execute:

```bash
# Run the GET /api/notes test
npx artillery run tests/load-tests/get-notes-test.yml

# To generate a detailed HTML report
npx artillery run --output report.json tests/load-tests/get-notes-test.yml
npx artillery report report.json
```

## Success Criteria

- 95% of requests should complete within 500ms
- Error rate should be less than 1%
- All requests should return valid JSON
- Response should include a "notes" array
