/* Joins numbered pictures and an optional sound file into an H.264 MP4, with the encoder that macOS brings along.
     swiftc -O tools/reel/encode.swift -o tools/out/encode
     tools/out/encode OUT.mp4 30 SOUND.wav|- FRAMES_FOLDER [FRAMES_FOLDER ...]     folders are played one after another */
import AVFoundation
import CoreGraphics
import ImageIO

let a = CommandLine.arguments
guard a.count > 4 else { print("encode OUT.mp4 FPS SOUND.wav|- FOLDER..."); exit(2) }
let out = URL(fileURLWithPath: a[1]), fps = Int32(a[2])!
let frames = a[4...].flatMap { d in
    try! FileManager.default.contentsOfDirectory(atPath: d).filter { $0.hasSuffix(".jpg") }.sorted().map { URL(fileURLWithPath: d + "/" + $0) }
}
func image(_ u: URL) -> CGImage { CGImageSourceCreateImageAtIndex(CGImageSourceCreateWithURL(u as CFURL, nil)!, 0, nil)! }
let W = image(frames[0]).width, H = image(frames[0]).height
try? FileManager.default.removeItem(at: out)
let writer = try! AVAssetWriter(outputURL: out, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let video = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 14_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: 60]])
let pixels = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: video, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
writer.add(video)
var sound: AVAssetWriterInput?, reader: AVAssetReader?, track: AVAssetReaderTrackOutput?
if a[3] != "-" {
    let asset = AVURLAsset(url: URL(fileURLWithPath: a[3])), t = asset.tracks(withMediaType: .audio)[0]
    reader = try! AVAssetReader(asset: asset)
    reader!.timeRange = CMTimeRange(start: .zero, duration: CMTime(value: CMTimeValue(frames.count), timescale: fps))
    track = AVAssetReaderTrackOutput(track: t, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false])
    reader!.add(track!); reader!.startReading()
    sound = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVNumberOfChannelsKey: 2, AVSampleRateKey: 48000, AVEncoderBitRateKey: 256_000])
    writer.add(sound!)
}
writer.startWriting(); writer.startSession(atSourceTime: .zero)
let group = DispatchGroup(), space = CGColorSpace(name: CGColorSpace.itur_709)!
var i = 0
group.enter()
video.requestMediaDataWhenReady(on: DispatchQueue(label: "video")) {
    while video.isReadyForMoreMediaData {
        if i == frames.count { video.markAsFinished(); group.leave(); return }
        autoreleasepool {
            var b: CVPixelBuffer?
            CVPixelBufferPoolCreatePixelBuffer(nil, pixels.pixelBufferPool!, &b)
            CVPixelBufferLockBaseAddress(b!, [])
            let c = CGContext(data: CVPixelBufferGetBaseAddress(b!), width: W, height: H, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(b!), space: space, bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
            c.draw(image(frames[i]), in: CGRect(x: 0, y: 0, width: W, height: H))
            CVPixelBufferUnlockBaseAddress(b!, [])
            pixels.append(b!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps))
        }
        i += 1
    }
}
if let sound = sound {
    group.enter()
    sound.requestMediaDataWhenReady(on: DispatchQueue(label: "sound")) {
        while sound.isReadyForMoreMediaData {
            guard let s = track!.copyNextSampleBuffer() else { sound.markAsFinished(); group.leave(); return }
            sound.append(s)
        }
    }
}
group.wait()
let end = DispatchSemaphore(value: 0)
writer.finishWriting { end.signal() }
end.wait()
if writer.status != .completed { print("FAILED", writer.error as Any); exit(1) }
let done = AVURLAsset(url: out)
print(out.path, String(format: "%.2f s", CMTimeGetSeconds(done.duration)), "\(W)x\(H)", "sound tracks:", done.tracks(withMediaType: .audio).count, "frames:", frames.count)
