import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EmployeeDetail from './EmployeeDetail';
import api from '@/lib/api';

// Mock Next.js Navigation Hooks
jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'emp-123' }),
}));

// Mock Link from Next.js
jest.mock('next/link', () => {
  return ({ children, href }) => <a href={href}>{children}</a>;
});

// Mock the Axios api instance
jest.mock('@/lib/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
  },
}));

const mockLogs = [
  {
    id: 'log-1',
    employeeId: 'emp-123',
    status: 'active',
    totalWorkSecs: 3600, // 1 hour
    loggedAt: '2026-05-19T09:00:00Z',
  },
  {
    id: 'log-2',
    employeeId: 'emp-123',
    status: 'idle',
    totalWorkSecs: 3600,
    loggedAt: '2026-05-19T09:30:00Z',
  },
];

const mockHistory = [
  {
    date: '2026-05-19',
    totalWorkSecs: 3600,
    totalIdleSecs: 30,
  },
  {
    date: '2026-05-18',
    totalWorkSecs: 7200, // 2 hours
    totalIdleSecs: 60,
  },
];

describe('EmployeeDetail Component (Dashboard)', () => {
  beforeEach(() => {
    api.get.mockImplementation((url) => {
      if (url.includes('/logs')) {
        return Promise.resolve({ data: mockLogs });
      }
      if (url.includes('/history')) {
        return Promise.resolve({ data: mockHistory });
      }
      return Promise.reject(new Error('Unknown endpoint'));
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('renders the layout, header titles, and date picker', async () => {
    render(<EmployeeDetail />);

    // Verify back navigation link exists
    const backLink = screen.getByText(/Back to Dashboard/i);
    expect(backLink).toBeInTheDocument();
    expect(backLink.closest('a')).toHaveAttribute('href', '/dashboard');

    // Verify primary title & descriptions are present
    expect(screen.getByText('Employee Performance')).toBeInTheDocument();
    expect(screen.getByText('Activity details and historical performance')).toBeInTheDocument();

    // Verify the date input is initialized with today's date
    const dateInput = screen.queryByRole('textbox', { type: 'date' }) || screen.getByDisplayValue(new Date().toISOString().split('T')[0]);
    expect(dateInput).toBeInTheDocument();
  });

  test('performs initial data fetching and renders statistics correctly', async () => {
    render(<EmployeeDetail />);

    // Verify metrics appear
    await waitFor(() => {
      // 3600 work seconds translates to '01:00:00'
      expect(screen.getAllByText('01:00:00')[0]).toBeInTheDocument(); // Today's active time
      expect(screen.getAllByText('00:54:00')[0]).toBeInTheDocument(); // Last 7 days average (90% of active: 3600 * 0.9 = 3240s = 54 mins)
    });

    // Verify network fetch requests were triggered with the correct URLs
    expect(api.get).toHaveBeenCalledWith(
      '/employees/emp-123/logs',
      expect.any(Object)
    );
    expect(api.get).toHaveBeenCalledWith(
      '/employees/emp-123/history'
    );
  });

  test('renders the tabular session lists chronologically', async () => {
    render(<EmployeeDetail />);

    await waitFor(() => {
      // Expect the sessions section to load
      expect(screen.queryByText('Loading sessions...')).not.toBeInTheDocument();
    });

    // Check table headers
    expect(screen.getByText('SESSION RANGE')).toBeInTheDocument();
    expect(screen.getByText('DURATION')).toBeInTheDocument();
    expect(screen.getByText('WORK ADDED')).toBeInTheDocument();

    // Check session data row
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Idle')).toBeInTheDocument();
  });

  test('renders empty session placeholder if no logs are found for the selected date', async () => {
    // Re-mock api.get to return empty logs once for the logs and history requests
    api.get.mockResolvedValueOnce({ data: [] });
    api.get.mockResolvedValueOnce({ data: [] });

    render(<EmployeeDetail />);

    await waitFor(() => {
      expect(screen.getByText('No sessions recorded for this date.')).toBeInTheDocument();
    });
  });

  test('triggers date parameter updates when date selection is altered by the user', async () => {
    render(<EmployeeDetail />);

    const newDate = '2026-05-15';
    const dateInput = screen.getByDisplayValue(new Date().toISOString().split('T')[0]);

    // Change date input
    fireEvent.change(dateInput, { target: { value: newDate } });

    await waitFor(() => {
      // Verify date state change triggered a secondary fetch call containing the new parameter
      expect(api.get).toHaveBeenLastCalledWith(
        '/employees/emp-123/logs',
        expect.objectContaining({
          params: { date: newDate }
        })
      );
    });
  });

  test('renders 30-day historical chart table cells correctly', async () => {
    render(<EmployeeDetail />);

    await waitFor(() => {
      // Historical log date check
      expect(screen.getByText('2026-05-19')).toBeInTheDocument();
      expect(screen.getByText('2026-05-18')).toBeInTheDocument();
    });

    // Check weekday names display
    expect(screen.getByText('Tuesday')).toBeInTheDocument(); // 2026-05-19 is Tuesday
    expect(screen.getByText('Monday')).toBeInTheDocument();  // 2026-05-18 is Monday

    // Check statuses
    expect(screen.getAllByText('Completed')).toHaveLength(2);
  });
});
