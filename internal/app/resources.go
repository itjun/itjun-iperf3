package app

import "io/fs"

// Resources contains the compile-time assets supplied by the executable.
// Frontend retains its frontend/dist prefix for Wails.
type Resources struct {
	Frontend fs.FS
	AppIcon  []byte
}
