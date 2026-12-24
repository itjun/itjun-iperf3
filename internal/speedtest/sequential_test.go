package speedtest

import (
	"context"
	"errors"
	"fmt"
	"slices"
	"testing"
	"time"
)

type sequenceEndpoint struct {
	endpoint
	calls   [][]string
	stopped bool
}

func (*sequenceEndpoint) provision(context.Context) error { return nil }
func (*sequenceEndpoint) linux() bool                     { return false }
func (*sequenceEndpoint) startServer(context.Context, int, time.Duration) (int, string, error) {
	return 5201, "test", nil
}
func (e *sequenceEndpoint) stopServer(string) { e.stopped = true }
func (e *sequenceEndpoint) iperfStream(_ context.Context, args []string, _ time.Duration, line func(string)) error {
	e.calls = append(e.calls, args)
	rate := len(e.calls) * 1000000
	line(fmt.Sprintf(`{"event":"interval","data":{"sum":{"end":1,"bits_per_second":%d}}}`, rate))
	line(fmt.Sprintf(`{"event":"end","data":{"sum_received":{"seconds":1,"bits_per_second":%d}}}`, rate))
	return nil
}

func TestSequentialPair(t *testing.T) {
	for _, server := range []string{SideA, SideB} {
		t.Run(server, func(t *testing.T) {
			p := Params{}
			p.Normalize()
			cli, srv := &sequenceEndpoint{}, &sequenceEndpoint{}
			a, b := cli, srv
			if server == SideA {
				a, b = b, a
			}
			var partial *Summary
			s := Service{emit: func(_ string, data any) {
				if ev, ok := data.(PathEvent); ok {
					partial = ev.Summary
					if len(cli.calls) != 1 {
						t.Fatal("unexpected round boundary")
					}
				}
			}}
			sum, samples, err := s.runPair(context.Background(), "test", 0, a, b, Candidate{Server: server, Target: Addr{IP: "127.0.0.1"}}, p)
			if err != nil || len(cli.calls) != 2 || !srv.stopped || partial == nil || partial.AB != 1e6 || partial.BA != 0 {
				t.Fatalf("calls %v partial %+v err %v", cli.calls, partial, err)
			}
			for i, args := range cli.calls {
				if slices.Contains(args, "--bidir") || slices.Contains(args, "-R") != ((server == SideA) == (i == 0)) {
					t.Fatalf("round %d: %v", i, args)
				}
			}
			if sum.AB != 1e6 || sum.BA != 2e6 || sum.Seconds != 2 || len(samples) != 2 || samples[0].Direction != DirForward || samples[1].Direction != DirReverse || samples[0].AB != 1e6 || samples[1].BA != 2e6 {
				t.Fatalf("%+v %+v", sum, samples)
			}
		})
	}
}

func TestStopBetweenRounds(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	cli, srv := &sequenceEndpoint{}, &sequenceEndpoint{}
	s := Service{emit: func(name string, _ any) {
		if name == EventPath {
			cancel()
		}
	}}
	sum, _, err := s.runPair(ctx, "test", 0, cli, srv, Candidate{Server: SideB}, Params{Direction: DirSequential})
	if !errors.Is(err, context.Canceled) || len(cli.calls) != 1 || !srv.stopped || sum.AB != 1e6 || sum.BA != 0 {
		t.Fatalf("%v %+v %v", cli.calls, sum, err)
	}
}
