module sui_git::repository;

use sui::event;
use sui::table::{Self, Table};
use sui::object::{Self, UID, ID};
use sui::tx_context::{Self, TxContext};
use sui::transfer;
use std::string::{Self, String};
use std::vector;

// ===== EVENTS =====
public struct RepositoryCreated has copy, drop {
    repository_id: ID,
    owner: address,
    name: String,
    description: String,
}

public struct FileUploaded has copy, drop {
    repository_id: ID,
    file_id: ID,
    blob_id: String,
    filename: String,
    uploader: address,
}

public struct CollaboratorAdded has copy, drop {
    repository_id: ID,
    collaborator: address,
    added_by: address,
}

public struct AccessGranted has copy, drop {
    repository_id: ID,
    granted_to: address,
    granted_by: address,
}

public struct AccessRevoked has copy, drop {
    repository_id: ID,
    revoked_from: address,
    revoked_by: address,
}

public struct BranchCreated has copy, drop {
    repository_id: ID,
    branch_name: String,
    created_by: address,
}

public struct BranchDeleted has copy, drop {
    repository_id: ID,
    branch_name: String,
    deleted_by: address,
}

public struct PRCreated has copy, drop {
    repository_id: ID,
    pr_id: u64,
    title: String,
    source_branch: String,
    target_branch: String,
    created_by: address,
}

public struct PRMerged has copy, drop {
    repository_id: ID,
    pr_id: u64,
    merged_by: address,
}

public struct PRClosed has copy, drop {
    repository_id: ID,
    pr_id: u64,
    closed_by: address,
}

// ===== OBJECTS =====
public struct Repository has key, store {
    id: UID,
    owner: address,
    name: String,
    description: String,
    collaborators: Table<address, bool>,
    files: Table<String, File>, // filename -> File
    commits: vector<Commit>,
    branches: Table<String, Branch>, // branch name -> Branch
    pull_requests: vector<PullRequest>, // all PRs
    current_pr_id: u64, // counter for PR IDs
    created_at: u64,
    is_private: bool,
    access_list: Table<address, bool>, // Additional access control for private repos
}

public struct File has store, drop {
    filename: String,
    blob_id: String, // Walrus blob ID
    size: u64,
    uploaded_at: u64,
    uploader: address,
}

public struct Commit has store, drop {
    message: String,
    author: address,
    timestamp: u64,
    file_changes: vector<String>, // list of filenames changed
}

public struct Branch has store, drop {
    name: String,
    latest_commit: String,
    created_at: u64,
    created_by: address,
}

public struct PullRequest has store, drop {
    id: u64,
    title: String,
    description: String,
    source_branch: String,
    target_branch: String,
    created_by: address,
    created_at: u64,
    status: String, // "open", "merged", "closed"
}

// ===== FUNCTIONS =====

// Create a new repository
public fun create_repository(
    name: String,
    description: String,
    ctx: &mut TxContext
): Repository {
    let mut repository = Repository {
        id: object::new(ctx),
        owner: tx_context::sender(ctx),
        name,
        description,
        collaborators: table::new(ctx),
        files: table::new(ctx),
        commits: vector::empty(),
        branches: table::new(ctx),
        pull_requests: vector::empty(),
        current_pr_id: 0,
        created_at: tx_context::epoch_timestamp_ms(ctx),
        is_private: true, // Private by default
        access_list: table::new(ctx),
    };

    // Add owner as collaborator
    table::add(&mut repository.collaborators, tx_context::sender(ctx), true);
    // Add owner to access list
    table::add(&mut repository.access_list, tx_context::sender(ctx), true);

    // Emit event
    event::emit(RepositoryCreated {
        repository_id: object::id(&repository),
        owner: tx_context::sender(ctx),
        name,
        description,
    });

    repository
}

// Add a collaborator to repository
public fun add_collaborator(
    repository: &mut Repository,
    collaborator: address,
    ctx: &mut TxContext
) {
    // Only owner can add collaborators
    assert!(repository.owner == tx_context::sender(ctx), 0);
    // Collaborator not already added
    assert!(!table::contains(&repository.collaborators, collaborator), 1);

    table::add(&mut repository.collaborators, collaborator, true);

    event::emit(CollaboratorAdded {
        repository_id: object::id(repository),
        collaborator,
        added_by: tx_context::sender(ctx),
    });
}

// Upload a file to repository (store Walrus blob reference)
public fun upload_file(
    repository: &mut Repository,
    filename: String,
    blob_id: String,
    size: u64,
    ctx: &mut TxContext
) {
    // Only collaborators can upload
    assert!(table::contains(&repository.collaborators, tx_context::sender(ctx)), 2);

    let file = File {
        filename: filename,
        blob_id,
        size,
        uploaded_at: tx_context::epoch_timestamp_ms(ctx),
        uploader: tx_context::sender(ctx),
    };

    // Add or update file - remove old file first
    if (table::contains(&repository.files, filename)) {
        table::remove(&mut repository.files, filename);
    };
    table::add(&mut repository.files, filename, file);

    let file_id = object::id_from_address(@0x0); // Use zero address for event ID
    event::emit(FileUploaded {
        repository_id: object::id(repository),
        file_id,
        blob_id,
        filename,
        uploader: tx_context::sender(ctx),
    });
}

// Create a commit
public fun create_commit(
    repository: &mut Repository,
    message: String,
    file_changes: vector<String>,
    ctx: &mut TxContext
) {
    // Only collaborators can commit
    assert!(table::contains(&repository.collaborators, tx_context::sender(ctx)), 2);

    let commit = Commit {
        message,
        author: tx_context::sender(ctx),
        timestamp: tx_context::epoch_timestamp_ms(ctx),
        file_changes,
    };

    vector::push_back(&mut repository.commits, commit);
}

// Set repository as private
public fun set_private(
    repository: &mut Repository,
    is_private: bool,
    ctx: &mut TxContext
) {
    // Only owner can change privacy
    assert!(repository.owner == tx_context::sender(ctx), 0);
    repository.is_private = is_private;
}

// Grant access to a user for private repository
public fun grant_access(
    repository: &mut Repository,
    user: address,
    ctx: &mut TxContext
) {
    // Only owner can grant access
    assert!(repository.owner == tx_context::sender(ctx), 0);
    // User not already in access list
    assert!(!table::contains(&repository.access_list, user), 1);

    table::add(&mut repository.access_list, user, true);

    event::emit(AccessGranted {
        repository_id: object::id(repository),
        granted_to: user,
        granted_by: tx_context::sender(ctx),
    });
}

// Revoke access from a user for private repository
public fun revoke_access(
    repository: &mut Repository,
    user: address,
    ctx: &mut TxContext
) {
    // Only owner can revoke access
    assert!(repository.owner == tx_context::sender(ctx), 0);
    // User must be in access list
    assert!(table::contains(&repository.access_list, user), 1);

    table::remove(&mut repository.access_list, user);

    event::emit(AccessRevoked {
        repository_id: object::id(repository),
        revoked_from: user,
        revoked_by: tx_context::sender(ctx),
    });
}

// Check if a user has access to repository
public fun has_access(repository: &Repository, addr: address): bool {
    !repository.is_private || table::contains(&repository.access_list, addr)
}

// ===== PUBLIC GETTERS =====

// Get repository owner
public fun get_owner(repository: &Repository): address {
    repository.owner
}

// Get repository name
public fun get_name(repository: &Repository): &String {
    &repository.name
}

// Check if address is collaborator
public fun is_collaborator(repository: &Repository, addr: address): bool {
    table::contains(&repository.collaborators, addr)
}

// Get file blob ID
public fun get_file_blob_id(repository: &Repository, filename: &String): &String {
    assert!(table::contains(&repository.files, *filename), 3);
    let file = table::borrow(&repository.files, *filename);
    &file.blob_id
}

// Get all commits
public fun get_commits(repository: &Repository): &vector<Commit> {
    &repository.commits
}

// Get repository files count
public fun get_files_count(repository: &Repository): u64 {
    table::length(&repository.files)
}

// Create a new branch
public fun create_branch(
    repository: &mut Repository,
    branch_name: String,
    latest_commit: String,
    ctx: &mut TxContext
) {
    // Only collaborators can create branches
    assert!(table::contains(&repository.collaborators, tx_context::sender(ctx)), 2);
    // Branch name must not already exist
    assert!(!table::contains(&repository.branches, branch_name), 4);

    let branch = Branch {
        name: branch_name,
        latest_commit,
        created_at: tx_context::epoch_timestamp_ms(ctx),
        created_by: tx_context::sender(ctx),
    };

    table::add(&mut repository.branches, branch_name, branch);

    event::emit(BranchCreated {
        repository_id: object::id(repository),
        branch_name,
        created_by: tx_context::sender(ctx),
    });
}

// Delete a branch
public fun delete_branch(
    repository: &mut Repository,
    branch_name: String,
    ctx: &mut TxContext
) {
    // Only owner can delete branches
    assert!(repository.owner == tx_context::sender(ctx), 0);
    // Branch must exist
    assert!(table::contains(&repository.branches, branch_name), 4);

    table::remove(&mut repository.branches, branch_name);

    event::emit(BranchDeleted {
        repository_id: object::id(repository),
        branch_name,
        deleted_by: tx_context::sender(ctx),
    });
}

// Create a pull request
public fun create_pull_request(
    repository: &mut Repository,
    title: String,
    description: String,
    source_branch: String,
    target_branch: String,
    ctx: &mut TxContext
) {
    // Only collaborators can create PRs
    assert!(table::contains(&repository.collaborators, tx_context::sender(ctx)), 2);
    // Source and target branches must exist
    assert!(table::contains(&repository.branches, source_branch), 4);
    assert!(table::contains(&repository.branches, target_branch), 4);

    let pr_id = repository.current_pr_id;
    repository.current_pr_id = pr_id + 1;

    let pr = PullRequest {
        id: pr_id,
        title,
        description,
        source_branch,
        target_branch,
        created_by: tx_context::sender(ctx),
        created_at: tx_context::epoch_timestamp_ms(ctx),
        status: string::utf8(b"open"),
    };

    vector::push_back(&mut repository.pull_requests, pr);

    event::emit(PRCreated {
        repository_id: object::id(repository),
        pr_id,
        title,
        source_branch,
        target_branch,
        created_by: tx_context::sender(ctx),
    });
}

// Merge a pull request
public fun merge_pull_request(
    repository: &mut Repository,
    pr_id: u64,
    ctx: &mut TxContext
) {
    // Only owner can merge PRs
    assert!(repository.owner == tx_context::sender(ctx), 0);

    // Find and update PR status
    let mut i = 0;
    let len = vector::length(&repository.pull_requests);
    while (i < len) {
        let pr = vector::borrow_mut(&mut repository.pull_requests, i);
        if (pr.id == pr_id) {
            assert!(pr.status == string::utf8(b"open"), 5);
            pr.status = string::utf8(b"merged");

            event::emit(PRMerged {
                repository_id: object::id(repository),
                pr_id,
                merged_by: tx_context::sender(ctx),
            });
            break
        };
        i = i + 1;
    };
}

// Close a pull request
public fun close_pull_request(
    repository: &mut Repository,
    pr_id: u64,
    ctx: &mut TxContext
) {
    // PR creator or owner can close PRs
    let sender = tx_context::sender(ctx);

    let mut i = 0;
    let len = vector::length(&repository.pull_requests);
    while (i < len) {
        let pr = vector::borrow_mut(&mut repository.pull_requests, i);
        if (pr.id == pr_id) {
            assert!(pr.status == string::utf8(b"open"), 5);
            assert!(pr.created_by == sender || repository.owner == sender, 0);
            pr.status = string::utf8(b"closed");

            event::emit(PRClosed {
                repository_id: object::id(repository),
                pr_id,
                closed_by: sender,
            });
            break
        };
        i = i + 1;
    };
}

// ===== ENTRY FUNCTIONS =====

// Entry function to create repository
public entry fun create_repo(
    name: String,
    description: String,
    ctx: &mut TxContext
) {
    let repository = create_repository(name, description, ctx);
    transfer::transfer(repository, tx_context::sender(ctx));
}

// Entry function to add collaborator
public entry fun add_collaborator_entry(
    repository: &mut Repository,
    collaborator: address,
    ctx: &mut TxContext
) {
    add_collaborator(repository, collaborator, ctx);
}

// Entry function to upload file
public entry fun upload_file_entry(
    repository: &mut Repository,
    filename: String,
    blob_id: String,
    size: u64,
    ctx: &mut TxContext
) {
    upload_file(repository, filename, blob_id, size, ctx);
}

// Entry function to create commit
public entry fun create_commit_entry(
    repository: &mut Repository,
    message: String,
    file_changes: vector<String>,
    ctx: &mut TxContext
) {
    create_commit(repository, message, file_changes, ctx);
}

// Entry function to set repository as private
public entry fun set_private_entry(
    repository: &mut Repository,
    is_private: bool,
    ctx: &mut TxContext
) {
    set_private(repository, is_private, ctx);
}

// Entry function to grant access
public entry fun grant_access_entry(
    repository: &mut Repository,
    user: address,
    ctx: &mut TxContext
) {
    grant_access(repository, user, ctx);
}

// Entry function to revoke access
public entry fun revoke_access_entry(
    repository: &mut Repository,
    user: address,
    ctx: &mut TxContext
) {
    revoke_access(repository, user, ctx);
}

// Entry function to create branch
public entry fun create_branch_entry(
    repository: &mut Repository,
    branch_name: String,
    latest_commit: String,
    ctx: &mut TxContext
) {
    create_branch(repository, branch_name, latest_commit, ctx);
}

// Entry function to delete branch
public entry fun delete_branch_entry(
    repository: &mut Repository,
    branch_name: String,
    ctx: &mut TxContext
) {
    delete_branch(repository, branch_name, ctx);
}

// Entry function to create pull request
public entry fun create_pull_request_entry(
    repository: &mut Repository,
    title: String,
    description: String,
    source_branch: String,
    target_branch: String,
    ctx: &mut TxContext
) {
    create_pull_request(repository, title, description, source_branch, target_branch, ctx);
}

// Entry function to merge pull request
public entry fun merge_pull_request_entry(
    repository: &mut Repository,
    pr_id: u64,
    ctx: &mut TxContext
) {
    merge_pull_request(repository, pr_id, ctx);
}

// Entry function to close pull request
public entry fun close_pull_request_entry(
    repository: &mut Repository,
    pr_id: u64,
    ctx: &mut TxContext
) {
    close_pull_request(repository, pr_id, ctx);
}